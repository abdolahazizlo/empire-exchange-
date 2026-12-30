# Empire Exchange — prototype

A Persian RTL, mobile-friendly static prototype for collecting exchange/order requests.

## Current scope
- Buy, sell, and currency-conversion request form.
- Required-field and positive-amount validation.
- Netlify Forms submission (exchange-request) with a honeypot field.
- Persian success page and clear non-transactional disclaimer.
- No live rate panel: no rate-provider API key is configured, so the prototype does not display market rates.

## Deployment
The site is designed for Netlify static hosting from the repository root. Netlify Forms must be enabled for the site and the form must be detected during a deploy. After deploying this branch, submit a test request and verify it appears in Netlify Forms before treating submissions as persisted.

## Safety and limitations
This is only a request-intake prototype. It does not quote rates, execute trades, transfer money, custody assets, connect wallets, or provide regulated exchange services. Do not collect identity documents, bank credentials, passwords, or payment details through this form. Obtain applicable legal/regulatory advice and implement appropriate security, privacy, KYC/AML, and operational controls before handling real transactions.
