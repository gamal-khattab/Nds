<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

class HomePageSeeder extends Seeder
{
    public function run(): void
    {
        $now = now();

        $fields = [
            'type' => 'landing',
            'status' => 'published',
            'market_scope' => json_encode(['sa', 'eg']),
            'published_at' => null,
            'updated_at' => $now,
        ];

        $pageId = DB::table('pages')->where('slug', 'home')->value('id');
        if ($pageId) {
            DB::table('pages')->where('id', $pageId)->update($fields);
        } else {
            $pageId = DB::table('pages')->insertGetId($fields + ['slug' => 'home', 'created_at' => $now]);
        }

        $translations = [
            'ar' => [
                'title' => 'حلول رقمية تصنع أثرًا',
                'summary' => 'نساعد المؤسسات الطموحة على تطوير أعمالها من خلال التكنولوجيا والتحول الرقمي.',
                'body' => [
                    'hero' => ['eyebrow' => 'NDS TECHNOLOGY', 'primary_cta_label' => 'تواصل معنا', 'primary_cta_url' => '#contact'],
                    'navigation' => [
                        ['label' => 'الرئيسية', 'href' => '#top'],
                        ['label' => 'خدماتنا', 'href' => '#services'],
                        ['label' => 'مشروعاتنا', 'href' => '#projects'],
                        ['label' => 'تواصل معنا', 'href' => '#contact'],
                    ],
                    'footer_text' => '© NDS Technology',
                ],
            ],
            'en' => [
                'title' => 'Digital solutions that make an impact',
                'summary' => 'We help ambitious organizations move forward through technology and digital transformation.',
                'body' => [
                    'hero' => ['eyebrow' => 'NDS TECHNOLOGY', 'primary_cta_label' => 'Contact us', 'primary_cta_url' => '#contact'],
                    'navigation' => [
                        ['label' => 'Home', 'href' => '#top'],
                        ['label' => 'Services', 'href' => '#services'],
                        ['label' => 'Projects', 'href' => '#projects'],
                        ['label' => 'Contact us', 'href' => '#contact'],
                    ],
                    'footer_text' => '© NDS Technology',
                ],
            ],
        ];

        foreach ($translations as $locale => $row) {
            $values = [
                'title' => $row['title'],
                'summary' => $row['summary'],
                'body' => json_encode($row['body'], JSON_UNESCAPED_UNICODE),
                'updated_at' => $now,
            ];
            $exists = DB::table('page_translations')->where('page_id', $pageId)->where('locale', $locale)->exists();
            if ($exists) {
                DB::table('page_translations')->where('page_id', $pageId)->where('locale', $locale)->update($values);
            } else {
                DB::table('page_translations')->insert($values + ['page_id' => $pageId, 'locale' => $locale, 'created_at' => $now]);
            }
        }
    }
}
