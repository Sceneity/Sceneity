/**
 * SEOHead - Dynamic SEO Meta & Structured Data Manager
 * Injects per-page metadata, canonical tags, Open Graph, Twitter Cards,
 * and JSON-LD schemas into document <head> using react-helmet-async.
 */

import React from 'react';
import { Helmet } from 'react-helmet-async';
import { SITE_DESCRIPTION, SITE_NAME, SITE_URL, SITE_OG_IMAGE } from '../config/seoConfig';

function absoluteUrl(value: any) {
    if (!value) return undefined;
    if (/^https?:\/\//i.test(value)) return value;
    return `${SITE_URL}${value.startsWith('/') ? value : `/${value}`}`;
}

export default function SEOHead({
    title,
    description = SITE_DESCRIPTION,
    keywords,
    canonical,
    ogType = 'website',
    ogImage = SITE_OG_IMAGE,
    ogImageAlt = `${SITE_NAME} - AI Creative Platform`,
    ogImageWidth = '1200',
    ogImageHeight = '630',
    twitterCard = 'summary_large_image',
    noindex,
    jsonLd,
    revisitAfter = '7 days',
    fbAppId,
    articlePublishedTime,
    articleModifiedTime,
    children,
}: any) {
    // Formulate clean title without duplicate brand name
    let fullTitle = title;
    if (!fullTitle) {
        fullTitle = `Create AI Images, Videos & Music Online | ${SITE_NAME}`;
    } else if (!fullTitle.includes(SITE_NAME)) {
        fullTitle = `${fullTitle} | ${SITE_NAME}`;
    }

    const fullCanonical = canonical ? absoluteUrl(canonical) : undefined;
    const metaImage = absoluteUrl(ogImage) || SITE_OG_IMAGE;
    const resolvedNoindex = Boolean(noindex);
    const robots = resolvedNoindex
        ? 'noindex, nofollow'
        : 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1';

    return (
        <Helmet>
            {/* Primary Meta Tags */}
            <title>{fullTitle}</title>
            <meta name="title" content={fullTitle} />
            <meta name="description" content={description} />
            {keywords && <meta name="keywords" content={keywords} />}
            <meta name="robots" content={robots} />
            <meta name="googlebot" content={robots} />
            <meta name="bingbot" content={robots} />
            <meta name="author" content={SITE_NAME} />
            <meta name="application-name" content={SITE_NAME} />
            <meta name="language" content="English" />
            <meta name="theme-color" content="#000000" />
            <meta name="revisit-after" content={revisitAfter} />

            {/* Canonical & Multilingual Alternate Links */}
            {fullCanonical && <link rel="canonical" href={fullCanonical} />}
            {fullCanonical && <link rel="alternate" hrefLang="en" href={fullCanonical} />}
            {fullCanonical && <link rel="alternate" hrefLang="x-default" href={fullCanonical} />}

            {/* Open Graph / Facebook */}
            <meta property="og:type" content={ogType} />
            <meta property="og:title" content={fullTitle} />
            <meta property="og:description" content={description} />
            <meta property="og:url" content={fullCanonical || `${SITE_URL}/`} />
            <meta property="og:image" content={metaImage} />
            <meta property="og:image:secure_url" content={metaImage} />
            <meta property="og:image:width" content={ogImageWidth} />
            <meta property="og:image:height" content={ogImageHeight} />
            <meta property="og:image:alt" content={ogImageAlt} />
            <meta property="og:site_name" content={SITE_NAME} />
            <meta property="og:locale" content="en_US" />
            <meta property="og:image:type" content="image/png" />
            {fbAppId && <meta property="fb:app_id" content={fbAppId} />}
            {articlePublishedTime && <meta property="article:published_time" content={articlePublishedTime} />}
            {articleModifiedTime && <meta property="article:modified_time" content={articleModifiedTime} />}

            {/* Twitter */}
            <meta name="twitter:card" content={twitterCard} />
            {fullCanonical && <meta name="twitter:url" content={fullCanonical} />}
            <meta name="twitter:title" content={fullTitle} />
            <meta name="twitter:description" content={description} />
            <meta name="twitter:image" content={metaImage} />
            <meta name="twitter:image:alt" content={ogImageAlt} />
            <meta name="twitter:creator" content="@Sceneity" />
            <meta name="twitter:site" content="@Sceneity" />

            {/* Structured Data (JSON-LD) */}
            {jsonLd && (
                <script type="application/ld+json">
                    {JSON.stringify(jsonLd)}
                </script>
            )}

            {children}
        </Helmet>
    );
}
