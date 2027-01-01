{!! '<' . '?xml version="1.0" encoding="UTF-8"?' . '>' !!}
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
    <channel>
        <title>Kajian Islam Sangatta</title>
        <link>{{ $siteUrl }}</link>
        <description>Media belajar Islam untuk memperdalam pemahaman tentang Al-Qur'an dan As-Sunnah sesuai dengan pemahaman Salaf di Kota Sangatta.</description>
        <language>id</language>
        <lastBuildDate>{{ $lastBuildDate }}</lastBuildDate>
        <atom:link href="{{ $feedUrl }}" rel="self" type="application/rss+xml" />
@foreach ($posts as $post)
        <item>
            <title><![CDATA[{!! str_replace(']]>', ']]]]><![CDATA[>', $post['title']) !!}]]></title>
            <link>{{ $post['url'] }}</link>
            <guid isPermaLink="true">{{ $post['url'] }}</guid>
            <description><![CDATA[{!! str_replace(']]>', ']]]]><![CDATA[>', $post['description']) !!}]]></description>
            <category><![CDATA[{!! str_replace(']]>', ']]]]><![CDATA[>', $post['category']) !!}]]></category>
            <pubDate>{{ $post['pubDate'] }}</pubDate>
@if (!empty($post['image']))
            <enclosure url="{{ $post['image'] }}" type="{{ $post['imageType'] }}" />
@endif
        </item>
@endforeach
    </channel>
</rss>
