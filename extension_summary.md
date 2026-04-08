# Typing Automator - Complete Technical & Functional Summary

## 1. Product Identification
- **Name:** Typing Automator
- **Current Version:** 1.0.0
- **Core Function:** Automated typing simulation tool for web browsers.
- **Support:** Compatible with standard text inputs, rich text editors (TinyMCE), and specific document platforms (Google Docs).

## 2. Core Functionality & Features

### Automated Typing Simulation
The extension simulates keyboard input character-by-character into the active web page element. It mimics human typing behavior by introducing random variations in keystroke delays.

- **Speed Control:** Adjustable typing speed from "Very Slow" (0.5x) to "Maximum" (10.0x).
- **Start/Stop Controls:** 
  - **Start:** Begins typing the currently loaded text.
  - **Stop:** Halts typing immediately.
  - **Countdown:** 4-second delay before typing starts to allow user positioning (when started from popup).
- **Context Awareness:** Automatically detects and types into:
  - Textareas & Inputs
  - `contenteditable` elements
  - TinyMCE Editors (via specialized bridge)
  - Google Docs canvases (via specialized iframe targeting)

### Document Management
- **DOCX Import:** Direct import of Microsoft Word documents (`.docx`) using Mammoth.js.
  - Extracts plain text.
  - Optionally extracts HTML structure if "Preserve formatting" is checked.
- **Text Cleaning:** Built-in "Clean" function to normalize text:
  - Removes smart quotes (`“` to `"`), dashes (`–` to `-`), and zero-width spaces.
  - Collapses multiple spaces and newlines.

### Key Configuration
- **Formatting Preservation:** Option to type raw HTML or plain text.
- **Editor Picker:** Ability to specifically target a TinyMCE editor by ID if multiple exist on the page.

### Licensing & Monetization
The extension operates on a local key-based licensing model:
- **Trial Mode:** Limited to 100 characters per execution.
- **Full Activation:** Unlocks unlimited text length.
- **Plans:** 3-Day, Monthly, and Yearly activation keys.
- **Security:** 
  - **Machine Locking:** Keys are tied to a unique machine code generated from the extension installation ID.
  - **Verification:** Uses SHA-256 hashing and checksums to validate keys offline (no server required).
  - **Expiration:** Local alarms check license validity periodically.

## 3. Technical Implementation (How It Works)

### Architecture
- **Popup (`popup.html/js`):** The main interface. Handles file imports, text processing, settings storage, and activation logic.
- **Background Service Worker (`background.js`):**
  - Manages context menus (right-click to type).
  - Handles cross-frame communication (ensuring typing commands reach nested iframes).
  - Monitors license expiration via the Alarms API.
- **Content Script (`content.js`):**
  - Injected into all frames.
  - Simulates keyboard events (`keydown`, `keypress`, `input`, `keyup`).
  - Handles editor-specific logic (e.g., Google Docs' hidden iframe).
  - Displays a visual typing progress indicator.
  - Coordinates via window messages for complex editors like TinyMCE.

### Data Flow
1.  **Input:** User pastes text or imports a DOCX file in the popup.
2.  **Storage:** Text and settings are saved to `chrome.storage.local`.
3.  **Command:** User clicks "Start".
4.  **Broadcast:** Background script broadcasts a `start_typing` message to the active tab.
5.  **Execution:** Content script receives the message, finds the focused element, and begins the typing loop.
6.  **Simulation:** For each character, events are dispatched to the DOM element with a calculated delay.

## 4. Privacy & Permissions Data

For the Privacy Policy, the following data handling practices apply:

### Permissions Usage
-   **`activeTab` / `scripting`:** Used solely to inject the typing engine into the current webpage to perform the typing action.
-   **`storage`:** Used to save user preferences (speed, text, license key) locally on the device.
-   **`alarms`:** Used to periodically check if the license key has expired.
-   **`webNavigation`:** Used to ensure the extension can identify and communicate with editor frames (iframes) within a page.
-   **`contextMenus`:** Adds "Start Typing" options to the right-click menu.

### Data Collection & Transmission
-   **No Remote Server:** The extension does **not** transmit any data to external servers. All operations are local.
-   **Local Storage:**
    -   **User Text:** The text to be typed is stored in local browser storage for convenience (persistence across restarts).
    -   **License Data:** Activation keys and machine codes are stored locally.
-   **No Tracking:** The extension does not track browsing history or user behavior on websites.

## 5. User Journey
1.  **Install:** User installs the extension.
2.  **Trial:** User can immediately type up to 100 characters to test functionality.
3.  **Activate:**
    -   User copies their "Machine Code" from the popup.
    -   User contacts the vendor (via WhatsApp/Email links) to purchase a key.
    -   User enters the provided key to unlock the full version.
4.  **Use:**
    -   Open Popup -> Paste Text / Import Doc -> Adjust Speed -> Click Start.
    -   Click on the target text field on the webpage.
    -   Watch the extension type the content automatically.
