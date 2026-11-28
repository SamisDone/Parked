// WebView2 on Windows and WebKitGTK on Linux both name the OS in their user
// agent, which is known before the first render, unlike an async Tauri call.
export const isWindows = navigator.userAgent.includes('Windows')

// The name people see for the Super key on their keyboard.
export const superKeyName = isWindows ? 'Win' : 'Super'
