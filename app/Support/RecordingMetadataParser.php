<?php

namespace App\Support;

use Carbon\Carbon;
use Carbon\CarbonInterface;
use Illuminate\Support\Str;

class RecordingMetadataParser
{
    /**
     * Canonical speaker lookup keyed by compact alphanumeric signature (lowercase, no spaces/punct).
     *
     * @var array<string, string>
     */
    private const SPEAKER_ALIASES = [
        // Muhammad Umar As-Sewed
        'muhammadumarassewed' => 'Ustadz Muhammad Umar As-Sewed',
        'muhammadbinumarassewed' => 'Ustadz Muhammad Umar As-Sewed',
        'muhammadassewed' => 'Ustadz Muhammad Umar As-Sewed',
        'muhammadumarasewed' => 'Ustadz Muhammad Umar As-Sewed',
        'muammadumarassewed' => 'Ustadz Muhammad Umar As-Sewed',

        // Ibrohim As-Sewed
        'ibrohimassewed' => 'Ustadz Ibrohim As-Sewed',
        'ibrohimbinmuhammadassewed' => 'Ustadz Ibrohim As-Sewed',
        'ibrahimbinmuhammadassewed' => 'Ustadz Ibrohim As-Sewed',
        'ibrahimassewed' => 'Ustadz Ibrohim As-Sewed',
        'ibrohimbinmuammadassewed' => 'Ustadz Ibrohim As-Sewed',

        // Helmi Bajri
        'helmibajri' => 'Ustadz Helmi Bajri',
        'helmibajry' => 'Ustadz Helmi Bajri',
        'abuamrhelmibajri' => 'Ustadz Helmi Bajri',
        'herlmibajri' => 'Ustadz Helmi Bajri',
        'helmybajri' => 'Ustadz Helmi Bajri',

        // Abu Muhammad Ashadi
        'abumuhammadashadi' => 'Ustadz Abu Muhammad Ashadi',
        'abumuhammadasyhadi' => 'Ustadz Abu Muhammad Ashadi',

        // Abu Faiz
        'abufaiz' => 'Ustadz Abu Faiz',
        'abulfaiz' => 'Ustadz Abu Faiz',
        'anufaiz' => 'Ustadz Abu Faiz',
        'abuafiz' => 'Ustadz Abu Faiz',

        // Abu Abdillah Muhammad As-Sarbini
        'abuabdillahmuhammadassarbini' => 'Ustadz Abu Abdillah Muhammad As-Sarbini',
        'abuabdillahmuhammadsarbinialmakassari' => 'Ustadz Abu Abdillah Muhammad As-Sarbini',
        'abuabdillahmuhammadsarbini' => 'Ustadz Abu Abdillah Muhammad As-Sarbini',
        'abuabdillahm' => 'Ustadz Abu Abdillah Muhammad As-Sarbini',

        // Abu Thalhah Abdul Ghofur
        'abuthalhahabdulghofur' => 'Ustadz Abu Thalhah Abdul Ghofur',
        'abutholhahabdulghofur' => 'Ustadz Abu Thalhah Abdul Ghofur',
        'abdulghofur' => 'Ustadz Abu Thalhah Abdul Ghofur',
        'abuthalhah' => 'Ustadz Abu Thalhah Abdul Ghofur',

        // Abul Abbas Hamzah Al-Fathin
        'abulabbashamzahalfathin' => 'Ustadz Abul Abbas Hamzah Al-Fathin',
        'abuabbashamzahfathin' => 'Ustadz Abul Abbas Hamzah Al-Fathin',
        'hamzahfathin' => 'Ustadz Abul Abbas Hamzah Al-Fathin',

        // Qomar Zainuddin Abdullah (Qomar Suaidi ZA)
        'qomarzainudinabdullah' => 'Ustadz Qomar Zainuddin Abdullah',
        'qomarzainuddinabdullah' => 'Ustadz Qomar Zainuddin Abdullah',
        'qomarsuaidi' => 'Ustadz Qomar Zainuddin Abdullah',
        'qomarsuaidy' => 'Ustadz Qomar Zainuddin Abdullah',
        'qomarsuaidiza' => 'Ustadz Qomar Zainuddin Abdullah',
        'qomarza' => 'Ustadz Qomar Zainuddin Abdullah',

        // Ayip Syafruddin
        'ayipsyafruddin' => 'Ustadz Ayip Syafruddin',
        'ayyipsyafruddin' => 'Ustadz Ayip Syafruddin',

        // Muhammad Afifuddin As-Sidawy
        'muhammadafifuddinassidawiy' => 'Ustadz Muhammad Afifuddin As-Sidawy',
        'muhammadafifuddinassidawy' => 'Ustadz Muhammad Afifuddin As-Sidawy',
        'afifudinasidawy' => 'Ustadz Muhammad Afifuddin As-Sidawy',
        'muhammadafiuddinassidawy' => 'Ustadz Muhammad Afifuddin As-Sidawy',

        // Abu Ismail Arif Dlingo
        'abuismailarifdlingo' => 'Ustadz Abu Ismail Arif Dlingo',
        'arifdlingo' => 'Ustadz Abu Ismail Arif Dlingo',

        // Others
        'abuirbadh' => 'Ustadz Abu Irbadh',
        'abuirbad' => 'Ustadz Abu Irbadh',
        'muhammadrijal' => 'Ustadz Muhammad Rijal',
        'rijal' => 'Ustadz Muhammad Rijal',
        'abdulmutisutarman' => "Ustadz Abdul Mu'ti Sutarman",
        'abdulmuthisutarman' => "Ustadz Abdul Mu'ti Sutarman",
        'abuabdirrahmanarif' => 'Ustadz Abu Abdirrahman Arif',
        'abuhamzahyusuf' => 'Ustadz Abu Hamzah Yusuf',
        'abukhuzaaharya' => "Ustadz Abu Khuza'ah Arya",
        'abujarirbukhori' => 'Ustadz Abu Jarir Bukhori',
        'abulabbasammarmutasim' => "Ustadz Abul Abbas Ammar Mu'tasim",
        'abiyyu' => 'Ustadz Abiyyu',
        'abiyyucileungsi' => 'Ustadz Abiyyu',
        'yazidcileungsi' => 'Ustadz Yazid Cileungsi',
        'syauqii' => 'Ustadz Syauqi',
        'syauqi' => 'Ustadz Syauqi',
        'ikhwan' => 'Ustadz Ikhwan',
        'numan' => "Ustadz Nu'man",
    ];

    /**
     * Normalize a raw radio recording title while keeping the WITA timestamp suffix.
     */
    public static function normalizeTitle(string $raw): string
    {
        $title = trim($raw);
        if ($title === '') {
            return '';
        }

        $suffix = '';
        if (preg_match('/\s*-\s*(\d{1,2}\s+[A-Za-z]{3,9}\s+\d{4}\s+\d{2}[:.]\d{2}\s+WITA)$/u', $title, $m)) {
            $suffix = ' - ' . preg_replace('/\s+/u', ' ', trim($m[1]));
            $title = trim(substr($title, 0, -strlen($m[0])));
        }

        // Convert underscore-delimited stream titles (e.g. LIVE+_Kajian_Rutin_|_...)
        if (substr_count($title, '_') >= 3) {
            $title = str_replace('_', ' ', $title);
            $title = preg_replace('/^LIVE\s*\+\s*/iu', 'LIVE ', $title) ?? $title;
        }

        // Strip leading LIVE / ONAIR / ON AIR / SIARAN LANGSUNG tags (with or without delimiter)
        $prefixPattern = '/^(?:\[?\s*(?:live\s+streaming|live|on\s*air|siaran\s+langsung)\s*\]?)(?:\s*(?:\|\||[|\-:•—])+\s*|\s+)/iu';
        for ($i = 0; $i < 4; $i++) {
            $next = preg_replace($prefixPattern, '', $title) ?? $title;
            if ($next === $title) {
                break;
            }
            $title = $next;
        }

        // Strip standalone LIVE / ONAIR segments surrounded by pipes
        $title = preg_replace('/\s*\|\|\s*(?:live|on\s*air|siaran\s+langsung)\s*(?=\|\||$)/iu', '', $title) ?? $title;
        $title = preg_replace('/\s*\|\s*(?:live|on\s*air|siaran\s+langsung)\s*(?=\||$)/iu', '', $title) ?? $title;

        // Clean repeated delimiters and stray dashes touching pipes
        $title = preg_replace('/(?:\s*\|\|\s*){2,}/u', ' || ', $title) ?? $title;
        $title = preg_replace('/\s*\|\|\s*/u', ' || ', $title) ?? $title;
        $title = preg_replace('/(?<!\|)\s*\|\s*(?!\|)/u', ' | ', $title) ?? $title;
        $title = preg_replace('/\s*-\s*(\|\|?)/u', ' $1', $title) ?? $title;
        $title = preg_replace('/(\|\|?)\s*-\s*/u', '$1 ', $title) ?? $title;

        // Clean decorative honorific dashes
        $title = preg_replace('/\s*-\s*(haf(?:idzah|izhah|idzhah|izah|idhah)ullah|rahimahullah|radhiyallahu\s+anhu(?:ma|m)?)\s*-?(?=\s|\|\||\||$)/iu', ' $1 ', $title) ?? $title;

        $title = preg_replace('/\s+/u', ' ', $title) ?? $title;
        $title = trim($title, " \t\n\r\0\x0B|-:•—");

        // Convert overwhelmingly ALL-CAPS titles to clean Title Case
        preg_match_all('/[A-Za-z]/u', $title, $letters);
        $totalLetters = count($letters[0]);
        if ($totalLetters >= 8) {
            preg_match_all('/[A-Z]/u', $title, $upperLetters);
            if ((count($upperLetters[0]) / $totalLetters) > 0.75) {
                $acronyms = ['FM', 'AM', 'LC', 'LC.', 'WITA', 'WIB', 'WIT', 'II', 'III', 'IV', 'SWT', 'SAW'];
                $title = preg_replace_callback('/[A-Za-z\']+\.?/u', static function (array $wm) use ($acronyms) {
                    $word = $wm[0];
                    $upper = strtoupper($word);
                    if (in_array($upper, $acronyms, true)) {
                        return $upper;
                    }
                    return ucfirst(strtolower($word));
                }, $title) ?? $title;
            }
        }

        $title = preg_replace('/\s+/u', ' ', $title) ?? $title;
        $title = trim($title, " \t\n\r\0\x0B|-:•—");

        return $title . $suffix;
    }

    /**
     * Extract and canonicalize a speaker name from a segment string.
     */
    public static function cleanSpeakerName(string $raw, string $prefix = 'Ustadz'): ?string
    {
        $candidate = str_replace('`', "'", trim($raw));

        // Remove URL-encoded garbage & streaming host tags
        $candidate = preg_replace('/%[0-9a-f]{1,2}\b/iu', ' ', $candidate) ?? $candidate;
        $candidate = preg_replace('/\(\s*klikhost[^)]*\)/iu', '', $candidate) ?? $candidate;

        // Normalize common spaced hyphens inside Arabic family/title parts before trimming dashes
        $candidate = preg_replace('/\b(as|al|ash|asy|ar|an|ad|at)\s*-\s*/iu', '$1-', $candidate) ?? $candidate;
        $candidate = preg_replace('/\ba\s+s\s*-\s*sewed\b/iu', 'As-Sewed', $candidate) ?? $candidate;

        // Cut off from honorifics (including common typos/truncations) onwards
        $candidate = preg_replace('/[\s,.;\-–—]*\bhaf[a-z]{3,16}(?:ll?ah?u?|ulla|ula)\b.*$/iu', '', $candidate) ?? $candidate;
        $candidate = preg_replace('/[\s,.;\-–—]*\brah[a-z]{3,14}ll?ah?u?\b.*$/iu', '', $candidate) ?? $candidate;

        // Cut off inline location / topic / session / host descriptions
        $candidate = preg_replace('/\s+(?:dari|di\s+(?:masjid|mesjid|studio|ma[\'’]?had|ponpes|saung|rumah)|masjid|mesjid|studio|ma[\'’]?had|ponpes|musholla|surau|tema|sesi\s+\d+|merdekadari|merdeka\s+dari|indahnya\s+menjadi|tidak\s+semua)\b.*$/iu', '', $candidate) ?? $candidate;

        // Cut off dangling dash-separated subtitle (e.g. " - Sesi 5(TJ) - ..." or " - Tidak Semua ...")
        $candidate = preg_replace('/\s+[-–—]\s+.+$/u', '', $candidate) ?? $candidate;

        // Strip trailing academic degrees safely (never matches inside "Ma'had")
        $candidate = preg_replace('/[\s,]*(?:\b(?:l\.?\s*c\.?|s\.?\s*pd\.?|s\.?\s*psi\.?|spsi|m\.?\s*pd\.?|m\.?\s*ag\.?|m\.?\s*si\.?|m\.?\s*a\.?))(?![\w\'’])\s*\.?/iu', ' ', $candidate) ?? $candidate;

        // Strip stray quotes/punctuation around words
        $candidate = preg_replace("/\s+'([a-z])/iu", ' $1', $candidate) ?? $candidate;
        $candidate = preg_replace('/\s+/u', ' ', $candidate) ?? $candidate;
        $candidate = trim($candidate, " \t\n\r\0\x0B|-:•—,.;'\"()");

        if (mb_strlen($candidate) < 4) {
            return null;
        }

        // Canonical lookup using compact alphanumeric key (strips spaces, hyphens, apostrophes)
        $key = strtolower(preg_replace('/[^a-z]/i', '', $candidate) ?? '');
        if ($prefix === 'Ustadz' && isset(self::SPEAKER_ALIASES[$key])) {
            return self::SPEAKER_ALIASES[$key];
        }

        // Fallback clean Title Case (keeps lowercase after apostrophe e.g. Mu'ti, Khuza'ah)
        $cased = preg_replace_callback('/(^|[\s\-])([a-z])/u', static fn (array $m) => $m[1] . mb_strtoupper($m[2]), mb_strtolower($candidate)) ?? $candidate;

        return Str::limit("{$prefix} {$cased}", 155, '');
    }

    /**
     * Clean and canonicalize a location string (eliminates typos, host tags, and duplicate variants).
     */
    public static function cleanLocation(string $raw): ?string
    {
        $loc = str_replace('`', "'", trim($raw));
        $loc = preg_replace('/%[0-9a-f]{0,2}\b/iu', ' ', $loc) ?? $loc;
        $loc = preg_replace('/\(\s*klikhost[^)]*\)/iu', '', $loc) ?? $loc;
        $loc = preg_replace('/\b(?:radhiyall(?:a)?hu\s+\'?anhu(?:ma|m)?|haf[a-z]{3,16}(?:ll?ah?u?|ulla|ula))\b/iu', '', $loc) ?? $loc;
        $loc = preg_replace('/\s*[\|}]+.*$/u', '', $loc) ?? $loc;
        $loc = preg_replace('/^(?:langsung\s+)?dari\s+/iu', '', $loc) ?? $loc;
        $loc = preg_replace('/\s+-\s+kanal\s+\d+\b.*$/iu', '', $loc) ?? $loc;
        $loc = preg_replace('/\s+-\s+\d{1,2}\s+[A-Za-z]{3,9}\s+\d{4}.*$/u', '', $loc) ?? $loc;
        $loc = trim(preg_replace('/\s+/u', ' ', $loc) ?? $loc, " \t\n\r\0\x0B|-:•—,.;'\"()%");

        if (mb_strlen($loc) < 4) {
            return null;
        }

        $lower = Str::lower($loc);

        // Discard bare/truncated garbage like "Masjid"
        if (preg_match('/^(?:masjid|mesjid|studio|ma\'?had|ponpes)$/u', $lower)) {
            return null;
        }

        // Canonical known locations (handles typos, spacing, backticks, FM/city variations)
        $rules = [
            '/\b(?:al[\s\-]?abro[r]?|ibnu\s+kat(?:si(?:r)?)?)\b/u' => 'Masjid Al-Abror - Ponpes Ibnu Katsir',
            '/\b(?:abu\s+bakar?a?|abu\s+bakr)\b.*\b(?:shid+i+q|shidiq|ashid+iq)\b|\b(?:abu\s+bakar|abu\s+bakr)\b/u' => "Masjid Abu Bakar Ash-Shiddiq - Ma'had Dhiyaussunnah Cirebon",
            '/\b(?:dhiya|diya|hiya)[\s\']*us?\s*sun+ah|\bdhiyaussunnah|\bdiyausunnah|\bdhiyaus\s+usnnah|\bdhiyaus\s+unnah\b/u' => "Ma'had Dhiyaussunnah Cirebon",
            '/\bindah\s*si[a-z]{0,2}r+/u' => 'Studio Indah Siar 91.8 FM',
            '/\b(?:al[\s\-]?bar[ao]kah|tepian\s+rasa)\b/u' => 'Masjid Al-Barokah Cipto Cirebon',
            '/\b(?:bayasut|syafi\'?i+e?|panjunan)\b/u' => "Masjid Asy-Syafi'i Bayasut Cirebon",
            '/\bat[\s\-]?taqwa\b/u' => 'Masjid At-Taqwa - Sangatta Seberang',
            '/\bagung\s+cimahi\b/u' => 'Masjid Agung Cimahi',
            '/\bislamic\s+center\b/u' => 'Masjid Al-Ittihad Islamic Center Cirebon',
        ];

        foreach ($rules as $pattern => $canonical) {
            if (preg_match($pattern, $lower)) {
                return $canonical;
            }
        }

        return Str::limit($loc, 175, '');
    }

    /**
     * Clean and canonicalize a kitab name (merges spelling variants, removes prefixes/bab/typos).
     */
    public static function cleanKitab(string $raw): ?string
    {
        $k = str_replace('`', "'", trim($raw));
        // Strip leading event/label prefixes and stray "bersama" typos onwards
        $k = preg_replace('/\s*\bb?bersa?ma?\b.*$/iu', '', $k) ?? $k;
        $k = preg_replace('/\s*\bbaersama\b.*$/iu', '', $k) ?? $k;
        $k = preg_replace('/^(?:rekaman\s+|dars\s+sant[ir]i\s+|santri\s+|taushiyah\s+subuh\s+|kaji?a?n\s+|kaajian\s+|pembahasan\s+|pemahasan\s+|penjelasan\s+|nahwu\s+)*(?:(?:kajian|kaajian|kajin)\s+)?(?:(?:rutin|islam\s+ilmiah|spesial)\s+)?(?:(?:senin|selasa|rabu|kamis|jumat|sabtu|ahad|minggu)\s+)?[:\-–—]?\s*/iu', '', $k) ?? $k;
        $k = preg_replace('/\s+lisy[\s\-]*syaikh.*$/iu', '', $k) ?? $k;
        $k = trim(preg_replace('/\s+/u', ' ', $k) ?? $k, " \t\n\r\0\x0B|-:•—,.;'\"()");

        if (mb_strlen($k) < 4) {
            return null;
        }

        $lower = Str::lower($k);

        // Discard bare/generic "kitab"
        if (preg_match('/^(?:kitab|kajian|dars)$/u', $lower)) {
            return null;
        }

        // Canonical known kitab rules (order matters: specific before general)
        $rules = [
            '/\bfathul\s+majid\b/u' => 'Fathul Majid',
            '/\bmanh?a?j+u?s?\s*sal+i+k?i*n\b|\bmanjahjussalikin\b/u' => 'Manhajus Salikin',
            '/\bkawakib\b/u' => 'Al-Kawakib Ad-Durriyyah',
            '/\b(?:a?jur+um+iy+ah|jurumiyyah)\b/u' => 'Al-Ajurrumiyyah',
            '/\btadz?kiratus\s+sami/u' => "Tadzkiratus Sami'",
            '/\bhidayatu?l\s+hayar[ao]\b/u' => 'Hidayatul Hayara',
            '/\btais[i]?r\s*\'?all?am\b/u' => "Taisir 'Allam",
            '/\baqidah\s+wa?s[h]?it[h]?iy+ah\b/u' => 'Aqidah Wasithiyyah',
            '/\baqidat[iu]s?\s*(?:as\s+)?salaf\b|\baqidah\s+(?:as\s+)?salaf\b/u' => 'Aqidatus Salaf wa Ashhabul Hadits',
            '/\bkitabul\s+ilmi\b/u' => 'Kitabul Ilmi',
            '/\braudhatul\s+anwar\b/u' => 'Raudhatul Anwar',
            '/\briyad+h?u?s[h]?\s*s[h]?[ao]lih[i]+n\b/u' => 'Riyadhus Shalihin',
            '/\bushul\s+tsala[t]?sah\b/u' => 'Ushul Tsalatsah',
            '/\bumdatul\s+ahkam\b/u' => 'Umdatul Ahkam',
            '/\btafsir\s+as[\s\-]*sa[\'’]?d(?:y|yi|i)\b|\btaisir\s+(?:al\s+)?kari+m\b/u' => "Tafsir As-Sa'di",
            '/\biqtidh?[ao]\'?/u' => "Iqtidha' Ash-Shirath Al-Mustaqim",
            '/\barba\'?in\s+(?:an[\s\-]*)?nawawiy/u' => "Al-Arba'in An-Nawawiyyah",
            '/\bmukhtas[h]?[ao]r\s+sir[ao]h\b/u' => 'Mukhtashar Sirah Rasul',
            '/\blam[u]?d+ur/u' => "Lam'ud Duril Mantsur",
            '/\blamhah\s+anil\s+firoq/u' => "Lamhah 'Anil Firaq Adh-Dhallah",
            '/\bkitabul\s+jami/u' => "Kitabul Jami' (Bulughul Maram)",
            '/\bkitabut\s+tauhid\b/u' => 'Kitabut Tauhid',
            '/\bal[\s\-]*qur\'?an\s+kitab\s+hidayah\b/u' => "Al-Qur'an Kitab Hidayah",
            '/\bal[\s\-]*kabair\b/u' => "Al-Kaba'ir",
            '/\btafsir\s+juz\s+\'?amma\b/u' => "Tafsir Juz 'Amma",
        ];

        foreach ($rules as $pattern => $canonical) {
            if (preg_match($pattern, $lower)) {
                return $canonical;
            }
        }

        return Str::limit($k, 175, '');
    }

    /**
     * Extract structured metadata from a recording title string.
     *
     * @return array{clean_title: string, speaker: ?string, kitab: ?string, location: ?string, type: string, recorded_at: ?Carbon}
     */
    public static function parse(string $rawTitle, ?CarbonInterface $fallbackDate = null): array
    {
        $cleanTitle = self::normalizeTitle($rawTitle);

        // Extract and remove WITA timestamp suffix for parsing
        $body = $cleanTitle;
        $recordedAt = $fallbackDate ? Carbon::instance($fallbackDate) : null;
        if (preg_match('/\s*-\s*(\d{1,2}\s+[A-Za-z]{3,9}\s+\d{4}\s+\d{2}[:.]\d{2})\s+WITA$/u', $body, $m)) {
            $body = trim(substr($body, 0, -strlen($m[0])));
            try {
                $tsStr = str_replace('.', ':', $m[1]);
                $parsed = Carbon::parse($tsStr, 'Asia/Makassar');
                $recordedAt = $parsed->utc();
            } catch (\Throwable $e) {
                // Keep fallbackDate
            }
        }

        $speaker = null;
        $kitab = null;
        $location = null;

        // Split on || first, else single |
        $segments = str_contains($body, '||')
            ? preg_split('/\s*\|\|\s*/', $body)
            : (str_contains($body, '|') ? preg_split('/\s*\|\s*/', $body) : [$body]);
        $segments = array_values(array_filter(array_map('trim', $segments ?: [])));

        // Pass 1: Detect Ustadz first (covers common typos like Alustadz, Ai Utstadz, Al Usadz, Ustaz, Ustad, Ustsadz, Sutadz)
        $ustadzPattern = '/(?:bersama\s+)?(?:(?:al|ai)[\s\-]*)?(?:ustsadz|utstadz|ustadz|usadz|sutadz|ustaz|ustad)\s+(.+)/iu';
        foreach ($segments as $seg) {
            if (preg_match($ustadzPattern, $seg, $sm)) {
                $speaker = self::cleanSpeakerName($sm[1], 'Ustadz');
                if ($speaker !== null) {
                    break;
                }
            }
        }

        // Pass 2: Fallback to Syaikh only if no Ustadz was found and not preceded by "lisy" (kitab author)
        if ($speaker === null) {
            foreach ($segments as $seg) {
                if (preg_match('/(?<!lisy[\s\-])(?<!karya\s)\bsyaikh\s+(.+)/iu', $seg, $sm)) {
                    $speaker = self::cleanSpeakerName($sm[1], 'Syaikh');
                    if ($speaker !== null) {
                        break;
                    }
                }
            }
        }

        // Location & Kitab detection
        foreach ($segments as $seg) {
            if ($location === null && preg_match('/\b(masji[do]a?|mesjid|studiop?|ma\'?had|ponpes|musholla|surau)\b/iu', $seg)) {
                $cleanedLoc = self::cleanLocation($seg);
                if ($cleanedLoc !== null) {
                    // Only accept segments containing "bersama" when they match a known canonical location
                    if (! preg_match('/\bbersam[a]?\b/iu', $seg) || ! str_contains($cleanedLoc, 'Bersam')) {
                        $location = $cleanedLoc;
                    }
                }
            }

            if ($kitab === null) {
                if (preg_match('/\b(?:kitab|kitabul|kitabut|syarh|ushul\s+tsalasah|raudhatul\s+anwar|manhajus\s+salikin|tadzkiratus\s+sami|riyadhus\s+shalihin|umdatul\s+ahkam|bulughul\s+maram|arbain\s+nawawi|qawa\'?idul\s+arba|aqidah\s+wasithiyah)\b/iu', $seg)) {
                    $cleanedKitab = self::cleanKitab($seg);
                    if ($cleanedKitab !== null && ! preg_match('/\b(masji[do]|mesjid|studio)\b/iu', $cleanedKitab)) {
                        $kitab = $cleanedKitab;
                    }
                }
            }
        }

        // Type classification
        $allLower = Str::lower($body);
        $type = 'rutin';
        if (preg_match('/\b(dauroh|daurah|tabligh\s+akbar)\b/u', $allLower)) {
            $type = 'dauroh';
        } elseif (preg_match('/\b(khutbah|jum\'?at)\b/u', $allLower)) {
            $type = 'khutbah';
        } elseif (preg_match('/\b(tahsin|tajwid|murottal|nahwu|shorof|bahasa\s+arab)\b/u', $allLower)) {
            $type = 'tahsin';
        } elseif (preg_match('/\b(spesial|tematik|bedah\s+buku|nikah|muslimah)\b/u', $allLower)) {
            $type = 'spesial';
        }

        return [
            'clean_title' => $cleanTitle,
            'speaker' => $speaker,
            'kitab' => $kitab,
            'location' => $location,
            'type' => $type,
            'recorded_at' => $recordedAt,
        ];
    }
}
