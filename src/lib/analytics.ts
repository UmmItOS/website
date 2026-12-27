import { SITE_URL } from './seo';

const GA_MEASUREMENT_ID = 'G-JW9VN7VWC6';
const PRODUCTION_HOST = new URL(SITE_URL).hostname;

export const PRODUCTION_GA_LOADER = `{
  if (location.hostname === ${JSON.stringify(PRODUCTION_HOST)} && !window.gtag) {
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag('js', new Date());
    window.gtag('config', ${JSON.stringify(GA_MEASUREMENT_ID)});
    const script = document.createElement('script');
    script.async = true;
    script.src = 'https://www.googletagmanager.com/gtag/js?id=${GA_MEASUREMENT_ID}';
    document.head.appendChild(script);
  }
}`;
