import secrets
import time
from collections import defaultdict, deque
from threading import Lock
from typing import Callable, Deque, Dict, Optional, Tuple

from fastapi import Depends, Header, HTTPException, Request, status

from app.config import settings


def get_client_ip(request: Request) -> str:
    """Extract client IP safely, preferring the first hop of X-Forwarded-For behind Render's proxy."""
    forwarded_for = request.headers.get("x-forwarded-for")
    if forwarded_for:
        first_ip = forwarded_for.split(",")[0].strip()
        if first_ip:
            return first_ip
    if request.client and request.client.host:
        return request.client.host
    return "unknown"


class SlidingWindowRateLimiter:
    """Thread-safe in-memory per-IP sliding-window rate limiter suitable for single-instance demo APIs."""

    def __init__(self) -> None:
        self._hits: Dict[Tuple[str, str], Deque[float]] = defaultdict(deque)
        self._lock = Lock()

    def check(self, bucket: str, client_ip: str, limit: int, window_seconds: int = 60) -> Tuple[bool, int]:
        if limit <= 0:
            return True, 0

        now = time.monotonic()
        cutoff = now - window_seconds
        key = (bucket, client_ip)

        with self._lock:
            dq = self._hits[key]
            while dq and dq[0] <= cutoff:
                dq.popleft()

            if len(dq) >= limit:
                retry_after = max(1, int(window_seconds - (now - dq[0])) + 1)
                return False, retry_after

            dq.append(now)
            return True, 0

    def reset(self) -> None:
        with self._lock:
            self._hits.clear()


rate_limiter = SlidingWindowRateLimiter()


def require_demo_write_key(x_api_key: Optional[str] = Header(default=None, alias="X-API-Key")) -> None:
    """
    Optional write guard for public demo deployments.
    When DEMO_WRITE_API_KEY is unset/empty (default for open buildathon demos), requests pass.
    When configured, callers must supply a matching X-API-Key header.
    """
    expected = (settings.DEMO_WRITE_API_KEY or "").strip()
    if not expected:
        return
    if not x_api_key or not secrets.compare_digest(x_api_key.strip(), expected):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Missing or invalid X-API-Key header for write operation.",
        )


def rate_limit(bucket: str, limit_getter: Callable[[], int], window_seconds: int = 60):
    """FastAPI dependency enforcing per-IP sliding-window rate limits when RATE_LIMIT_ENABLED is true."""

    def _dependency(
        request: Request,
        _: None = Depends(require_demo_write_key),
    ) -> None:
        if not settings.RATE_LIMIT_ENABLED:
            return
        client_ip = get_client_ip(request)
        allowed, retry_after = rate_limiter.check(bucket, client_ip, limit_getter(), window_seconds)
        if not allowed:
            raise HTTPException(
                status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                detail=f"Rate limit exceeded for {bucket}. Please retry in {retry_after}s.",
                headers={"Retry-After": str(retry_after)},
            )

    return _dependency
