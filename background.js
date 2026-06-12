// background.js
// Opens DataCheck as a full-page tab when the extension icon is clicked

chrome.action.onClicked.addListener(() => {
  chrome.tabs.create({ url: chrome.runtime.getURL('app.html') });
});
