# Core Voice Intelligence

## Welcome and automatic listening

Each launch shows the local time and workshop counts. **Open Studio** or Escape enters the workspace. Select the CoreForm logo to return to the welcome screen. **Briefing** turns the startup summary on or off. Enabling it here also enables speech, unmutes Core and restores audible volume if it was zero.

Select **Listen for Hey Core on launch** to enable voice and switch to wake mode. Grant microphone permission when requested. Wait until the briefing ends and the screen says **Say “Hey Core”** or **Hey Core active**. Say **Hey Core** by itself. Wait for **Listening**, then ask a question such as “Show me my pending orders.” Check the transcript and press Send if review is enabled. Windows desktop speech handles this locally, including when local inference is off.

**Stop** pauses automatic listening until Resume or restart. Switching away, minimizing Studio or opening a record dialog releases the microphone. Automatic listening resumes in the foreground when the dialog is closed. Opening Ask manually lets you type. Close the assistant to return to automatic listening. To keep the microphone off on future launches, clear the launch checkbox. Changing activation mode or disabling voice also clears it.

If you see **Microphone unavailable**, check the input and permissions in Voice settings and Windows. Test the microphone, then use **Test recognition** with an English sentence. A successful sound check alone cannot verify word recognition.

## First use

Open **Ask**, then the sliders button labeled **Voice settings**. Voice interaction is off by default. Start with **Test speaker** and **Test microphone**. Choose a microphone after granting Windows and WebView2 permission. Some devices only appear by name after access is granted. **Test recognition** transcribes a sample without running a business tool. Choose a Windows voice, speed, volume and output. The automatic setting prefers a supported English male desktop voice, with a slightly slower rate. Use the Windows default output if device selection is unavailable.

For manual activation, use the microphone button or F8 while Studio has focus. The shortcut can be changed. Wait for the listening indicator. Speak, then pause. With review on, check the transcript, correct the text and press Send. Low confidence prompts require review even if automatic submission is selected.

- **Push to talk** listens for one utterance.
- **Wake word** starts a visible foreground session. Say “Hey Core” or “Okay Core” separately. Wait for the spoken cue or listening indicator, then ask the question. An unrecognized phrase starts another attempt. Waiting for a wake phrase has no silence timeout. The question after the cue still has a timeout. This does not authenticate the speaker.
- **Continuous** resumes listening after a reply. Disable transcript review for hands-free turns. A draft pauses the session for visual review. With the microphone active, say “Core, end conversation” to stop. During playback use Stop or the shortcut to interrupt. The microphone is closed during synthesis and playback to prevent feedback.

The square button stops the session. Escape closes the assistant. If launch listening is enabled, closing the assistant returns to wake mode unless paused. Disable voice entirely in settings. Muting controls speech output. Startup briefings and save confirmations have independent opt-ins. Spoken business information can be heard by others nearby.

## Working with records

Ask for revenue this month, follow up with “How about last month?” and then “Compare them.” Comparisons run chronologically. A month in progress may be compared with a full previous month. Percentages require a positive baseline. Use YYYY-MM-DD for typed custom dates. Stock and balances are current snapshots.

Ask to open the pricing calculator, show pending orders, show PETG stock or list products by revenue. Clear Core filter restores all records after a filtered navigation. Selected records and ordinal references such as the second product use session context. Be specific about shared names and verify dates.

For a custom quotation give grams, material or spool ID and duration. Check machine basis, material, customer and every price in the editor. Expense and order drafts also require review. No spoken agreement can save a draft. Core cannot send messages or operate a printer.

## Implementation

The WebView captures mono audio only after activation. The audio worklet groups samples into 32 ms frames at 16 kHz. An adaptive energy threshold, short pre-roll and silence timer segment speech. Each segment is bounded to about 29 seconds. The question timeout is separate. Wake capture limits end silence to 650 ms. Recognition and playback use separate audio sessions. The orb responds to measured input amplitude or the playback analyser. Local synthesis prepares the next chunk during playback. Motion follows the Studio accessibility controls.

A fixed C# helper uses the Windows .NET Framework System.Speech APIs. Cargo compiles it under ignored gen and Tauri bundles it as a resource. Rust launches only that fixed helper without a shell. Messages pass over private pipes. Neither audio nor text is placed on a command line. The bridge accepts only catalog, synthesis, dictation and wake grammar requests. Timeouts and cancellation terminate the child process. There is no raw recording store.

Windows desktop dictation and local voices were chosen because this laptop already has them. Whisper.cpp and faster-whisper would add model files and another runtime or native build. Piper requires a separate engine and licensed voice model. Reconsider these if local English dictation quality or voice naturalness is insufficient. No cloud speech API or background wake service is used.

Session controls invalidate stale responses. The active model request is abortable. Only a complete validated selection can run a read-only tool. Preferences use the separate core.voice.v1 WebView storage key. Conversation history is memory-only, limited to 30 turns and cleared on record refresh or exit. Choose Clear on close for shorter retention. No business schema changes are needed.

## Verification

Run the locked Rust tests first to compile the speech bridge. Run npm run test:voice on Windows with Chrome, US English desktop recognition and a local voice installed. This test mixes generated clips with a silent synthetic input on the worklet clock. It uses the real Windows helper, muted browser playback and a synthetic Studio list. It checks the microphone track lifecycle, speech, navigation, wake phrase, continuous mode, unavailability, preference reload and absence of saves. Do not point tests at a production profile.

## Reviewed workflows in 0.4

Open Ask or use your configured voice mode. Try a print estimate with material, grams per unit and hours. Correct the weight, change the margin or add a design fee. Ask to turn it into an order or quotation and supply the customer name. If packaging covers several units, tell Core whether the amount applies per unit or per order. Check the cost breakdown, machine basis, line price, quantity, deadline and customer. A new customer can be included with a new sale. Use the existing editor for more complex multi-line changes.

Payments need a matching order, an amount or an explicit remaining-balance instruction, and a method. Installment payments match existing unpaid schedules. A stock adjustment records a movement. Recording a failed attempt with consumed material prepares the job and waste together. No commands go to equipment. Incomplete details stay in the session. Use an ID when multiple records match.

**Confirm and save** submits the latest visible proposal. Spoken agreement cannot save it. **Discard** clears it. Ask to undo the last draft step before saving. A failed verification means you should inspect the records before retrying. For saved entries use normal Studio corrections.

Under Voice settings, edit or clear the usual margin, material and payment method. They apply to previews only. The pitch control uses playback detuning and also changes playback speed. Choose a licensed English voice installed on Windows. Core prefers supported English male voices and does not clone anyone. PETG, PLA, STL, metric units and peso amounts are expanded for speech.
