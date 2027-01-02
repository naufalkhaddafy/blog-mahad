<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class TrustCloudflareIp
{
    public function handle(Request $request, Closure $next): Response
    {
        $remoteAddr = (string) $request->server->get('REMOTE_ADDR', '');

        // Only trust forwarded IP headers when the direct connection comes from a
        // private/loopback proxy (Docker bridge, Nginx Proxy Manager, cloudflared).
        $isFromProxy = $remoteAddr === ''
            || $remoteAddr === '127.0.0.1'
            || $remoteAddr === '::1'
            || filter_var(
                $remoteAddr,
                FILTER_VALIDATE_IP,
                FILTER_FLAG_NO_PRIV_RANGE | FILTER_FLAG_NO_RES_RANGE
            ) === false;

        if ($isFromProxy) {
            $realIp = $this->resolveRealIp($request);
            if ($realIp !== null) {
                $request->server->set('REMOTE_ADDR', $realIp);
                $request->headers->set('X-Forwarded-For', $realIp);
                $request->headers->set('X-Real-IP', $realIp);
            }

            // Preserve original HTTPS scheme when Cloudflare Tunnel terminates TLS
            // and forwards plain HTTP to Nginx Proxy Manager.
            $cfVisitor = (string) $request->headers->get('CF-Visitor', '');
            $xfp = strtolower((string) $request->headers->get('X-Forwarded-Proto', ''));
            if (
                $xfp === 'https'
                || ($cfVisitor !== '' && str_contains(strtolower($cfVisitor), '"https"'))
            ) {
                $request->headers->set('X-Forwarded-Proto', 'https');
                $request->server->set('HTTPS', 'on');
                $request->server->set('SERVER_PORT', 443);
            }
        }

        return $next($request);
    }

    private function resolveRealIp(Request $request): ?string
    {
        // 1. Prefer Cloudflare's authoritative client IP header
        $cfIp = trim((string) $request->headers->get('CF-Connecting-IP', ''));
        if ($cfIp !== '' && filter_var($cfIp, FILTER_VALIDATE_IP) !== false) {
            return $cfIp;
        }

        // 2. Fallback: True-Client-IP
        $trueClientIp = trim((string) $request->headers->get('True-Client-IP', ''));
        if ($trueClientIp !== '' && filter_var($trueClientIp, FILTER_VALIDATE_IP) !== false) {
            return $trueClientIp;
        }

        // 3. Fallback: first valid public IP from X-Forwarded-For chain
        $xff = (string) $request->headers->get('X-Forwarded-For', '');
        if ($xff !== '') {
            foreach (explode(',', $xff) as $part) {
                $candidate = trim($part);
                if (
                    $candidate !== ''
                    && filter_var(
                        $candidate,
                        FILTER_VALIDATE_IP,
                        FILTER_FLAG_NO_PRIV_RANGE | FILTER_FLAG_NO_RES_RANGE
                    ) !== false
                ) {
                    return $candidate;
                }
            }
        }

        return null;
    }
}
