import Document, { Head, Html, Main, NextScript } from 'next/document';
import Script from 'next/script';
import { ReactElement } from 'react';
import {
  reportedErrorsGlobalKey,
  suppressedErrorPatterns,
} from 'src/lib/error';
import theme from 'src/theme';

const dataDogConfig = {
  clientToken: process.env.DATADOG_CLIENT_TOKEN,
  applicationId: process.env.DATADOG_APP_ID,
  site: 'datadoghq.com',
  // Keep in sync with the datadog:sourcemaps script in package.json
  service: 'mpdx-react',
  sessionSampleRate: 100,
  sessionReplaySampleRate: 20,
  trackUserInteractions: true,
  trackResources: true,
  trackLongTasks: true,
  defaultPrivacyLevel: 'mask-user-input',
  env: process.env.DD_ENV,
  version: process.env.GIT_COMMIT_SHA,
  allowedTracingUrls: [process.env.API_URL],
};

// Matches an invite code value after its key, raw or URL-encoded any number of
// times. Only the source crosses into beforeSendSource, so it must not rely on
// lookbehind.
const inviteCodePattern =
  /(inviteCode(?:=|%(?:25)*3D))[^&#]*?(?=[&#]|%(?:25)*2[36]|$)/gi;

// beforeSend has to reach the browser as source text because JSON.stringify
// drops functions. Only the patterns cross over, as data — a call to any
// imported helper would compile to a module lookup that doesn't exist here.
// Avoiding modern JS features like const, arrow functions, and optional chaining
// because this script can't be compiled.
export const beforeSendSource = `function (event, context) {
  var inviteCodePattern = new RegExp(${JSON.stringify(
    inviteCodePattern.source,
  )}, 'gi');
  var scrub = function (value) {
    return typeof value === 'string'
      ? value.replace(inviteCodePattern, '$1[REDACTED]')
      : value;
  };
  if (event.view) {
    event.view.url = scrub(event.view.url);
    event.view.referrer = scrub(event.view.referrer);
  }
  if (event.resource) {
    event.resource.url = scrub(event.resource.url);
  }
  if (event.error && event.error.resource) {
    event.error.resource.url = scrub(event.error.resource.url);
  }

  if (event.type !== 'error') {
    return true;
  }

  var message = (event.error && event.error.message) || '';
  if (${JSON.stringify(suppressedErrorPatterns)}.some(function (pattern) {
    return message.includes(pattern);
  })) {
    return false;
  }

  // Drop errors the link already reported
  var reported = window[${JSON.stringify(reportedErrorsGlobalKey)}];
  var error = context && context.error;
  if (reported && error) {
    if (error.networkError && reported.has(error.networkError)) {
      return false;
    }
    var graphQLErrors = error.graphQLErrors;
    var count = (graphQLErrors && graphQLErrors.length) || 0;
    for (var index = 0; index < count; index++) {
      if (reported.has(graphQLErrors[index])) {
        return false;
      }
    }
  }

  return true;
}`;

export const dataDogRumScript = `!function(a,e,t,n,s){a=a[s]=a[s]||{q:[],onReady:function(e){a.q.push(e)}},(s=e.createElement(t)).async=1,s.src=n,(n=e.getElementsByTagName(t)[0]).parentNode.insertBefore(s,n)}(window,document,"script","https://www.datadoghq-browser-agent.com/datadog-rum-v5.js","DD_RUM"),DD_RUM.onReady(function(){DD_RUM.init(Object.assign(${JSON.stringify(
  dataDogConfig,
)},{beforeSend:${beforeSendSource}}))});`;

class MyDocument extends Document {
  render(): ReactElement {
    return (
      <Html lang="en">
        <Head>
          <meta name="theme-color" content={theme.palette.mpdxBlue.main} />
          <link
            href="https://fonts.googleapis.com/css2?family=Source+Sans+Pro:wght@300;400;700&display=swap"
            rel="stylesheet"
          />
          {process.env.HELPJUICE_ORIGIN && (
            <link
              rel="stylesheet"
              href={`${process.env.HELPJUICE_ORIGIN}/swifty.css`}
            />
          )}
          {/* The swifty.js script initializes in response to a DOMContentLoaded
           * event, but that event has fired by the time the script is executed
           * when using the Next.js <Script> component. To workaround this, we
           * have to use a native <script> element and cannot use async or
           * defer. This is not ideal for first-load performance and should be
           * switched to <Script> as soon as Helpjuice can fix their swifty.js
           * script.
           * Caleb Cox reached out to HelpJuice on August 30, 2024, and they
           * a ticket for the issue on October 10, 2024.
           * https://helpjuice.canny.io/feature-requests/p/swifty-swiftyjs-beacon-setup-fails-due-to-domcontentloaded-event-already-fired
           */}
          {process.env.HELPJUICE_ORIGIN && (
            <script
              dangerouslySetInnerHTML={{
                __html: `window.helpjuice_account_url = window.location.origin + '/api/helpjuice';
window.helpjuice_contact_us_url = '${process.env.HELPJUICE_ORIGIN}/contact-us';
window.helpjuiceSwiftyConfig = { widgetPosition: 'bottomRight' };
window.helpjuiceSwiftyUrlMap = {};`,
              }}
            />
          )}
          {process.env.HELPJUICE_ORIGIN && (
            <script src={`${process.env.HELPJUICE_ORIGIN}/swifty.js`} />
          )}
          {process.env.DATADOG_CONFIGURED === 'true' && (
            <Script id="datadog-rum" strategy="afterInteractive">
              {dataDogRumScript}
            </Script>
          )}
          {process.env.GOOGLE_TAG_MANAGER_CONTAINER_ID && (
            <Script id="google-analytics" strategy="afterInteractive">
              {`(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src='https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);})(window,document,'script','dataLayer','${process.env.GOOGLE_TAG_MANAGER_CONTAINER_ID}');`}
            </Script>
          )}
        </Head>
        <body>
          <Main />
          <NextScript />
        </body>
      </Html>
    );
  }
}

export default MyDocument;
