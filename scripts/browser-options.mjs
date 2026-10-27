/** Use bundled Chromium in CI; Windows authors may use their installed Edge. */
export const browserOptions={headless:true,...(process.env.BROWSER_PATH
  ?{executablePath:process.env.BROWSER_PATH}
  :process.env.PLAYWRIGHT_CHANNEL?{channel:process.env.PLAYWRIGHT_CHANNEL}
  :process.platform==='win32'?{channel:'msedge'}:{})};
