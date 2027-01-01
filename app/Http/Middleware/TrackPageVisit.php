<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;
use App\Models\PageVisit;
use Carbon\Carbon;
use Illuminate\Support\Str;

class TrackPageVisit
{
    /**
     * Handle an incoming request.
     *
     * @param  \Closure(\Illuminate\Http\Request): (\Symfony\Component\HttpFoundation\Response)  $next
     */
    public function handle(Request $request, Closure $next): Response
    {
        $response = $next($request);

        // Hanya track request GET dan response sukses
        // Izinkan request Inertia (navigasi SPA) tapi blokir AJAX biasa (misal API search)
        $isInertia = $request->header('X-Inertia') === 'true';
        $isRegularAjax = $request->ajax() && !$isInertia;

        if ($request->isMethod('GET') && $response->getStatusCode() === 200 && !$isRegularAjax) {

            // Jangan track request ke aset/file
            if (preg_match('/\.(css|js|jpg|jpeg|png|gif|svg|ico|woff|woff2|ttf|eot|xml|txt|json)$/i', $request->path())) {
                return $response;
            }

            // Jangan track bot/crawler/monitoring agar statistik pengunjung akurat
            $userAgent = (string) $request->userAgent();
            if ($userAgent === '' || preg_match('/bot|crawl|spider|slurp|mediapartners|facebookexternalhit|twitterbot|whatsapp|telegrambot|discordbot|curl|wget|python-requests|go-http-client|headlesschrome|lighthouse|pingdom|uptimerobot|gtmetrix|ahrefs|semrush|mj12bot|dotbot|bytespider|gptbot|claudebot|google-extended|googleother|google-cloudvertexbot/i', $userAgent)) {
                return $response;
            }

            $sessionId = request()->hasSession() ? $request->session()->getId() : Str::slug($request->ip() ?? 'unknown');
            // Truncate URL to 255 chars to prevent database "Data too long" errors (SQLSTATE 22001)
            $url = substr($request->fullUrl(), 0, 255);
            $today = Carbon::today()->toDateString();
            
            // Opsional: cegah duplikat per session per URL per hari
            $isVisited = PageVisit::where('url', $url)
                ->where('session_id', $sessionId)
                ->where('visited_date', $today)
                ->exists();

            if (!$isVisited) {
                PageVisit::create([
                    'url' => $url,
                    'ip_address' => $request->ip(),
                    'user_agent' => substr($request->userAgent() ?? '', 0, 500),
                    'session_id' => $sessionId,
                    'user_id' => auth()->check() ? auth()->id() : null,
                    'referer' => $request->headers->get('referer'),
                    'visited_date' => $today,
                ]);
            }
        }

        return $response;
    }
}
