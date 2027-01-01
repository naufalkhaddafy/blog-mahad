<!DOCTYPE html>
<html lang="{{ str_replace('_', '-', app()->getLocale()) }}">

<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">

    <link rel="icon" href="{{ asset('assets/logo-kis-new.png') }}" type="image/png">
    <link rel="apple-touch-icon" href="{{ asset('assets/logo-kis-share-new.png') }}">
    <link rel="manifest" href="/manifest.json">
    <link rel="alternate" type="application/rss+xml" title="Kajian Islam Sangatta RSS Feed" href="{{ url('/feed.xml') }}">
    <meta name="theme-color" content="#06331e">
    @php
        $isPublicView = str_starts_with($page['component'] ?? '', 'Blogs/') || ($page['component'] ?? '') === 'Error';
    @endphp
    <script>
        (function () {
            try {
                var saved = localStorage.getItem('appearance');
                var mode = saved || '{{ $isPublicView ? 'dark' : 'light' }}';
                var isDark = mode === 'dark' || (mode === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches);
                document.documentElement.classList.toggle('dark', isDark);
            } catch (e) {}
        })();
    </script>
    <link rel="preconnect" href="https://fonts.bunny.net">
    <link href="https://fonts.bunny.net/css?family=plus-jakarta-sans:400,500,600,700,800|amiri:400,700&display=swap" rel="stylesheet" />

    @php
        $meta = $page['props']['meta'] ?? null;
        $title = $meta->title ?? config('app.name', 'Kajian Islam Sangatta');
        $description =
            $meta->description ??
            "Kajian Islam Sangatta, Media belajar Islam untuk memperdalam pemahaman tentang Al-Qur'an dan As-Sunnah sesuai dengan pemahaman Salaf - kajianislamsangatta.com";
        $url = $meta->url ?? url()->current();
        $image = $meta->image ?? asset('assets/logo-kis-share-new.png');
        $ogType = $meta->type ?? 'website';
        $sizeHeight = $ogType === 'article' ? 451 : 800;

        $jsonLdGraph = [
            [
                "\x40type" => 'Organization',
                "\x40id" => url('/') . '#organization',
                'name' => 'Kajian Islam Sangatta',
                'url' => url('/'),
                'logo' => [
                    "\x40type" => 'ImageObject',
                    'url' => asset('assets/logo-kis-new.png'),
                ],
                'sameAs' => [
                    'https://t.me/kajianislamsangatta',
                    'https://www.instagram.com/galeripostersangatta',
                ],
            ],
            [
                "\x40type" => 'WebSite',
                "\x40id" => url('/') . '#website',
                'url' => url('/'),
                'name' => 'Kajian Islam Sangatta',
                'publisher' => ["\x40id" => url('/') . '#organization'],
                'potentialAction' => [
                    "\x40type" => 'SearchAction',
                    'target' => url('/belajar-islam') . '?search={search_term_string}',
                    'query-input' => 'required name=search_term_string',
                ],
            ],
        ];

        if ($ogType === 'article') {
            $articleSchema = [
                "\x40type" => 'Article',
                'headline' => $title,
                'description' => $description,
                'image' => [$image],
                'mainEntityOfPage' => ["\x40type" => 'WebPage', "\x40id" => $url],
                'publisher' => ["\x40id" => url('/') . '#organization'],
                'author' => [
                    "\x40type" => 'Person',
                    'name' => $meta->author ?? 'Kajian Islam Sangatta',
                ],
            ];
            if (!empty($meta->published_at)) {
                $articleSchema['datePublished'] = $meta->published_at;
            }
            if (!empty($meta->updated_at)) {
                $articleSchema['dateModified'] = $meta->updated_at;
            }
            if (!empty($meta->category)) {
                $articleSchema['articleSection'] = $meta->category;
            }
            $jsonLdGraph[] = $articleSchema;

            $breadcrumbItems = [
                [
                    "\x40type" => 'ListItem',
                    'position' => 1,
                    'name' => 'Beranda',
                    'item' => url('/'),
                ],
                [
                    "\x40type" => 'ListItem',
                    'position' => 2,
                    'name' => 'Belajar Islam',
                    'item' => url('/belajar-islam'),
                ],
            ];
            $nextPos = 3;
            if (!empty($meta->category) && !empty($meta->category_slug)) {
                $breadcrumbItems[] = [
                    "\x40type" => 'ListItem',
                    'position' => $nextPos++,
                    'name' => $meta->category,
                    'item' => url('/belajar-islam?category=' . $meta->category_slug),
                ];
            }
            $breadcrumbItems[] = [
                "\x40type" => 'ListItem',
                'position' => $nextPos,
                'name' => $title,
                'item' => $url,
            ];
            $jsonLdGraph[] = [
                "\x40type" => 'BreadcrumbList',
                'itemListElement' => $breadcrumbItems,
            ];
        }

        $jsonLdPayload = [
            "\x40context" => 'https://schema.org',
            "\x40graph" => $jsonLdGraph,
        ];
        $jsonLdString = json_encode($jsonLdPayload, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);
    @endphp

    @routes
    @viteReactRefresh
    @vite(['resources/css/app.css', 'resources/js/app.tsx', "resources/js/pages/{$page['component']}.tsx"])
    @inertiaHead

    @if (empty($__inertiaSsrResponse) || empty(trim($__inertiaSsrResponse->head)))
        <title inertia>{{ $title }}</title>
        <link rel="canonical" href="{{ $url }}" inertia="canonical">
        <meta name="robots" content="index, follow" inertia="robots">
        <meta name="description" content="{{ $description }}" inertia="description">
        <meta property="og:title" content="{{ $title }}" inertia="og:title">
        <meta property="og:description" content="{{ $description }}" inertia="og:description">
        <meta property="og:type" content="{{ $ogType }}" inertia="og:type">
        <meta property="og:url" content="{{ $url }}" inertia="og:url">
        <meta property="og:image" content="{{ $image }}" inertia="og:image">
        <meta name="twitter:card" content="summary_large_image" inertia="twitter:card">
        <meta name="twitter:title" content="{{ $title }}" inertia="twitter:title">
        <meta name="twitter:description" content="{{ $description }}" inertia="twitter:description">
        <meta name="twitter:image" content="{{ $image }}" inertia="twitter:image">
    @endif

    <meta name="author" content="Kajian Islam Sangatta">
    <meta property="og:site_name" content="kajianislamsangatta.com">
    <meta property="og:image:width" content="800">
    <meta property="og:image:height" content="{{ $sizeHeight }}">
    @if (empty($__inertiaSsrResponse) || !str_contains($__inertiaSsrResponse->head, 'rel="canonical"'))
        <link rel="canonical" href="{{ $url }}" inertia="canonical">
    @endif
    @if (empty($__inertiaSsrResponse) || !str_contains($__inertiaSsrResponse->head, 'property="og:title"'))
        <meta property="og:title" content="{{ $title }}" inertia="og:title">
        <meta property="og:description" content="{{ $description }}" inertia="og:description">
        <meta property="og:type" content="{{ $ogType }}" inertia="og:type">
        <meta property="og:url" content="{{ $url }}" inertia="og:url">
        <meta property="og:image" content="{{ $image }}" inertia="og:image">
        <meta name="twitter:card" content="summary_large_image" inertia="twitter:card">
        <meta name="twitter:title" content="{{ $title }}" inertia="twitter:title">
        <meta name="twitter:description" content="{{ $description }}" inertia="twitter:description">
        <meta name="twitter:image" content="{{ $image }}" inertia="twitter:image">
    @endif

    <!-- Structured Data (JSON-LD) -->
    <script type="application/ld+json">{!! $jsonLdString !!}</script>
</head>

<body class="font-sans antialiased">
    @inertia
</body>

</html>
