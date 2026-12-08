SAFEHER ADVANCED - SETUP GUIDE

PROJECT FILES
- index.html: webpage structure
- style.css: design and responsive layout
- app.js: SOS, contacts, GPS, shake, voice, fake call, audio recorder and battery functions
- manifest.json: installable PWA settings
- sw.js: offline app-shell caching
- icon.svg, icon-192.png, icon-512.png: app icons

RUN ON A LAPTOP
1. Extract safeher_advanced.zip.
2. Open the extracted folder in Visual Studio Code.
3. Install the "Live Server" extension if you do not already have one.
4. Right-click index.html and choose "Open with Live Server".
5. Keep the browser tab open while testing.
6. Allow location and microphone permissions only when you choose to test those features.

RUN ON A PHONE
1. Upload the extracted folder to an HTTPS host, or run it through a local development server accessible to your phone.
2. Open the HTTPS website in Chrome.
3. Allow location permission to test GPS.
4. Add a trusted contact using a test number you control.
5. Test the SOS flow without sending an actual emergency message.
6. Use the browser menu and choose "Install app" or "Add to Home screen".

IMPORTANT LIMITATIONS
- This is a browser-based student project, not a certified emergency service.
- SMS opens the messaging app. The user must review and press Send.
- Phone calls open the dialler. The user must confirm/place the call.
- Shake detection depends on device motion support and permissions.
- Voice recognition is browser-dependent and may need an internet connection.
- Fake call is a visual simulation only; it is not a real call.
- Audio recording requires microphone permission. Follow applicable privacy laws.
- GPS coordinates can sometimes be obtained without internet, but map links need internet to display.
- Offline support caches the app shell after the first successful online load. It does not provide offline maps, SMS, calls or guaranteed GPS.
- Browser/PWA background execution is restricted. Do not rely on the app to run continuously when closed.
- Emergency helpline availability and routing can vary. In India, 112 is the national emergency number.

SAFETY TESTING
Use dummy contacts and test without sending messages or making calls to emergency services.
Do not test SOS by contacting real emergency responders.
