jQuery(function ($) {

    let step = 0;
    let session = 0;
    let recordedBlob = null;
    let recorder;
    let chunks = [];
    let recognition;
    let transcribedText = '';
    let mediaStream;
    let accumulatedTranscript = ''; // stores finalized speech text
    let isRecording = false; // track if currently recording
    let currentMimeType = ""; // Store the MIME type being used

    /* =========================
       SAFE MIME DETECTION
    ========================= */
    function isIOS() {
        return /iPad|iPhone|iPod/.test(navigator.userAgent) && !window.MSStream;
    }

    function getSupportedMimeType() {
        if (isIOS()) {
            if (MediaRecorder.isTypeSupported('audio/mp4')) return 'audio/mp4';
            if (MediaRecorder.isTypeSupported('audio/aac')) return 'audio/aac';
        }

        if (MediaRecorder.isTypeSupported('audio/webm;codecs=opus')) return 'audio/webm;codecs=opus';
        if (MediaRecorder.isTypeSupported('audio/webm')) return 'audio/webm';

        return '';
    }

    function getExtensionFromMime(mime) {
        if (mime.includes('mp4')) return 'mp4';
        if (mime.includes('aac')) return 'aac';
        if (mime.includes('ogg')) return 'ogg';
        return 'webm';
    }

    const questions = [
        "Sleep and Recovery Profile",
        "Emotional Regulation",
        "Cognitive Function and Mental Performance",
        "Physical Energy Regulation",
        "Intention"
    ];

    /* =========================
       SPEECH RECOGNITION SETUP
    ========================= */

    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (SpeechRecognition) {
        recognition = new SpeechRecognition();
        recognition.continuous = true;
        recognition.interimResults = true;
        recognition.lang = 'en-US';

        recognition.onresult = (event) => {
            let interim_transcript = '';
            let final_transcript = '';

            for (let i = event.resultIndex; i < event.results.length; ++i) {
                if (event.results[i].isFinal) {
                    final_transcript += event.results[i][0].transcript;
                } else {
                    interim_transcript += event.results[i][0].transcript;
                }
            }

            accumulatedTranscript += final_transcript;
            $('#youmind-text-transcript').val(accumulatedTranscript + interim_transcript);
        };

        recognition.onend = () => {
            transcribedText = $('#youmind-text-transcript').val().trim();
            if (transcribedText.length > 0) $('#next').show();
        };
    }

    /* =========================
       QUESTION CONTENT
    ========================= */

    const questionContent = {
        1: {
            prompt: `
                <div class="youmind-question-prompt">
                    <p>
                        Looking at the past few months, and especially the past few weeks, how would you
                        describe your sleep overall?
                    </p>
                </div>
            `,
            guidance: `
                <div class="youmind-guidance">
                    <div class="youmind-guidance-title">Guidance for the user<br>You can describe whatever comes to mind. For example:</div>
                    <ul class="youmind-guidance-list">
                        <li>Falling asleep easily or struggling to fall asleep</li>
                        <li>Sleeping deeply or lightly</li>
                        <li>Restless or broken sleep</li>
                        <li>Waking calm or waking with tension</li>
                        <li>Feeling restored, neutral, or drained in the morning</li>
                        <li>Morning energy and emotional tone</li>
                    </ul>
                </div>
            `
        },
        2: {
            prompt: `
                <div class="youmind-question-prompt">
                    <p>
                        How would you describe your emotional state recently? What tends to show up most
                        often during your days?
                    </p>
                </div>
            `,
            guidance: `
                <div class="youmind-guidance">
                    <div class="youmind-guidance-title">Guidance for the user<br>You can share whatever feels relevant. For example:</div>
                    <ul class="youmind-guidance-list">
                        <li>Generally calm, tense, anxious, irritated, heavy, or emotionally flat</li>
                        <li>Stable mood or noticeable emotional spikes during the day</li>
                        <li>Emotional tension that comes in waves or feels present most of the time</li>
                        <li>Body tension, mental pressure, or emotional fatigue</li>
                        <li>How long this has been present weeks, months, or longer</li>
                    </ul>
                </div>
            `
        },
        3: {
            prompt: `
                <div class="youmind-question-prompt">
                    <p>
                        How does your mind feel when you are working or concentrating, across different types
                        of tasks?
                    </p>
                </div>
            `,
            guidance: `
                <div class="youmind-guidance">
                    <div class="youmind-guidance-title">Guidance for the user<br>You can describe whatever feels most true for you. For example:</div>
                    <ul class="youmind-guidance-list">
                        <li>Easy focus or difficulty getting started</li>
                        <li>Staying focused briefly or sustaining focus for long periods</li>
                        <li>Creative flow versus blocked or forced thinking</li>
                        <li>Clear and sharp focus that fades over time</li>
                        <li>Scattered, overloaded, or racing thoughts</li>
                        <li>Deep focus followed by mental fatigue or crashes</li>
                        <li>Feeling mentally present versus frequently distracted</li>
                    </ul>
                </div>
            `
        },
        4: {
            prompt: `
                <div class="youmind-question-prompt">
                    <p>
                        How does your physical energy typically move throughout the day? Is it mostly
                        sustained, or does it fluctuate at certain times?
                    </p>
                </div>
            `,
            guidance: `
                <div class="youmind-guidance">
                    <div class="youmind-guidance-title">Guidance for the user<br>You can describe whatever stands out. For example:</div>
                    <ul class="youmind-guidance-list">
                        <li>Morning energy versus slow or heavy starts</li>
                        <li>Midday drops, afternoon slumps, or evening rebounds</li>
                        <li>Steady energy or noticeable peaks and crashes</li>
                        <li>Wired but tired, physically fatigued with a busy mind</li>
                        <li>Energy changes linked to work, stress, meals, or rest</li>
                        <li>Times of day when energy feels strongest or weakest</li>
                    </ul>
                </div>
            `
        },
        5: {
            prompt: `
                <div class="youmind-question-prompt">
                    <p>
                        Right now, what would you most like to shift, support, or improve in your inner
                        experience or daily life?
                    </p>
                </div>
            `,
            guidance: `
                <div class="youmind-guidance">
                     <div class="youmind-guidance-title">Guidance for the user</div>
                     <p style="font-size: 0.9em; opacity: 0.8; margin-top: 5px;">
                        There is no right or wrong answer. You can speak about anything that feels relevant to you at
                        this moment. This might relate to how you feel, how you think, how you move through your
                        days, or how you relate to yourself and your environment. You can be specific or general.
                        Simply describe it in your own words.
                     </p>
                </div>
            `
        }
    };

    /* =========================
       RENDER FUNCTIONS
    ========================= */

    function renderProgressBar() {
        const items = questions.map((q, i) => {
            const n = i + 1;
            const cls = step === n ? 'active' : step > n ? 'completed' : '';
            return `
                <li class="youmind-progress-step ${cls}">
                    <div class="youmind-progress-step-number">${n}</div>
                    <div class="youmind-progress-step-label">${q.split(' ')[0]}</div>
                </li>
            `;
        }).join('');
        return `<ol class="youmind-progress-bar">${items}</ol>`;
    }

    function renderEmail() {
        
        const urlParams = new URLSearchParams(window.location.search);
        const partnerParam = urlParams.get('partner') || '';
        
        $('#youmind-form').html(`
            <div class="youmind-welcome-screen">
                <h1>Welcome to Your Wellness Journey</h1>
                <p class="subtitle">
                    Let’s begin by understanding your unique patterns and creating a
                    personalized wellness profile just for you. We'll ask ${questions.length} questions.
                </p>

                <div class="card">
                    <div class="icon">✉️</div>
                    <h2>Enter Your Email</h2>
                    <p>We’ll send your personalized wellness insights to this email address.</p>

                    <input type="text" id="youmind-name" placeholder="Enter your name..." required />
                    <input type="email" id="youmind-email" placeholder="Enter your email..." required />
                    <input type="text" id="youmind-partner" placeholder="Partner Affiliation..." value="${partnerParam.replace(/"/g, '&quot;')}" />
                    <div style="text-align: center; width: 100%;"><button id="youmind-start" style="display: block; margin: 0 auto; text-align: center;">Continue to Assessment</button></div>

                </div>
            </div>
        `);
    }

    function renderQuestion() {
        recordedBlob = null;
        transcribedText = '';
        accumulatedTranscript = '';
        $('#youmind-form').html(`
            ${renderProgressBar()}
            <h3>${questions[step - 1]}</h3>

            ${questionContent[step]?.prompt || ''}
            ${questionContent[step]?.guidance || ''}
            
            <p class="rec-bold">Record your response or upload audio.</p>

            <!-- ✅ New Info Text -->
            <p class="mic-info">
                🔈 Please make sure your microphone is <strong>enabled</strong> if not then <a href="#" class="youmind-mic-popup-btn">CLICK HERE</a> for instructions
            </p>

            <!-- Microphone Instructions Modal -->
            <div id="youmind-mic-modal" class="youmind-modal">
                <div class="youmind-modal-content">
                    <button class="youmind-mic-close-btn">&times;</button>
                    <img src="https://youmind.org/wp-content/uploads/2025/10/youmind-logo.png" alt="Youmind Logo" class="youmind-modal-logo">
                    <div class="youmind-modal-header">
                        <h2>Microphone Access Instructions</h2>
                    </div>
                    <div class="youmind-modal-body">
                        <p>
                            To allow browser microphone access, grant permission directly from the website prompt or go into your browser's settings (Chrome: Privacy and security › Site settings › Microphone) to enable access for specific sites or set defaults; you may also need to check your operating system's privacy settings for microphone access.
                        </p>
                    </div>
                </div>
            </div>
            <button id="record" class="youmind-record-btn">
                <svg class="youmind-mic-icon" xmlns="http://www.w3.org/2000/svg"
                    width="18" height="18" viewBox="0 0 24 24"
                    fill="none" stroke="currentColor" stroke-width="2"
                    stroke-linecap="round" stroke-linejoin="round">
                <path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"></path>
                <path d="M19 10v2a7 7 0 0 1-14 0v-2"></path>
                <line x1="12" y1="19" x2="12" y2="22"></line>
                </svg>
                <span>Record Audio</span>
            </button>
            
            <div id="status"></div>

            <!-- ✅ Added "type instead" option -->
            <p class="youmind-type-option" style="font-weight: 700; padding-top: 18px;">
                If you prefer to type your response, please 
                <a href="#" id="open-text-input" style="color:#4db3ff; text-decoration:underline;">click HERE</a>.
            </p>
            <div id="text-status" style="font-size: 15px; font-weight: 700; color: #bfbfbf; padding-bottom: 10px;"></div>
            
            <textarea id="youmind-text-transcript" cols="40" rows="6"
            style="width: 100%; min-height: 80px; border-radius: 12px; padding-left: 21px; padding-top: 10px;
            background: transparent; color:white; resize: none; overflow: hidden;"
            placeholder="Type your message here..." hidden></textarea> 

            <div class="youmind-upload-progress">
                <div class="youmind-upload-progress-bar"></div>
            </div>

            <button id="next" style="display:none;" data-label="Next">Next</button>

            <div class="youmind-input-area">
                <input type="file" id="audio-upload-input" accept="audio/*">
                <div id="audio-player-container"></div>
            </div>
          
        `);

        if (!SpeechRecognition) {
            // $('#record').hide(); // Allow recording even if no speech recognition
            $('#youmind-text-transcript').hide();
        }
    }

    /* =========================
       INIT
    ========================= */

    renderEmail();

    /* =========================
       START SESSION
    ========================= */

    $(document).on('click', '#youmind-start', function () {
        const btn = $(this);
        const name = $('#youmind-name').val();
        const email = $('#youmind-email').val();
        const partner = $('#youmind-partner').val();

        if (!name || name.trim() === '') {
            alert('Please enter your name');
            return;
        }

        if (!email || !/^\S+@\S+\.\S+$/.test(email)) {
            alert('Valid email required');
            return;
        }

        btn.prop('disabled', true).text('Please wait...');

        $.ajax({
            url: YOUMIND.ajax,
            type: 'POST',
            data: {
                action: 'youmind_start',
                name: name,
                email: email,
                partner_affiliation: partner,
                _ajax_nonce: YOUMIND.nonce
            },
            success: function (res) {
                if (!res.success) {
                    alert('Session failed. Please try again.');
                    btn.prop('disabled', false).text('Continue to Assessment');
                    return;
                }
                session = res.data.session;
                step = 1;
                $('#youmind-form').addClass('step-view');
                renderQuestion();
            },
            error: function (xhr, status, error) {
                let errorMessage = 'An error occurred. Please try again.';
                if (xhr.responseJSON && xhr.responseJSON.data && xhr.responseJSON.data.message) {
                    errorMessage = xhr.responseJSON.data.message;
                }
                alert(errorMessage);
                console.error("AJAX Error:", status, error, xhr.responseText);
                btn.prop('disabled', false).text('Continue to Assessment');
            }
        });
    });

    /* =========================
       SAFE MIME DETECTION
    ========================= */
    function isIOS() {
        return (/iPad|iPhone|iPod/.test(navigator.userAgent) ||
            (navigator.userAgent.includes("Mac") && "ontouchend" in document))
            && !window.MSStream;
    }

    function getSupportedMimeType() {
        if (isIOS()) {
            if (MediaRecorder.isTypeSupported('audio/mp4')) return 'audio/mp4';
            if (MediaRecorder.isTypeSupported('audio/aac')) return 'audio/aac';
        }

        if (MediaRecorder.isTypeSupported('audio/webm;codecs=opus')) return 'audio/webm;codecs=opus';
        if (MediaRecorder.isTypeSupported('audio/webm')) return 'audio/webm';

        return '';
    }

    function getExtensionFromMime(mime) {
        if (mime.includes('mp4')) return 'mp4';
        if (mime.includes('aac')) return 'aac';
        if (mime.includes('ogg')) return 'ogg';
        return 'webm';
    }

    /* =========================
       RECORDING
    ========================= */
    $(document).on('click', '#record', function () {
        const btn = $(this);

        // ✅ Always hide text input & status while recording
        $('#youmind-text-transcript').hide();
        $('#text-status').hide();
        $('#open-text-input').css({
            pointerEvents: 'none',
            opacity: '0.5',
            textDecoration: 'none'
        });

        if (isRecording) {
            // Stop recorder, but don't stop stream tracks yet — wait for onstop
            if (recorder && recorder.state === 'recording') recorder.stop();
            if (recognition) recognition.stop();

            btn.removeClass('recording').find('span').text('Record Audio');
            $('#status').text('Recording stopped.');
            isRecording = false;

            // ✅ Re-enable typing option after recording stops
            $('#open-text-input').css({
                pointerEvents: 'auto',
                opacity: '1',
                textDecoration: 'underline'
            });
            return;
        }

        recordedBlob = null;
        chunks = [];
        $('#audio-upload-input').val('');
        $('#audio-player-container').empty();
        $('#status').text('');

        navigator.mediaDevices.getUserMedia({ audio: true }).then(stream => {
            mediaStream = stream;

            if (recognition) {
                try {
                    recognition.start();
                } catch (e) { console.warn('Recognition failed to start', e); }
            }

            currentMimeType = getSupportedMimeType();
            const options = currentMimeType ? { mimeType: currentMimeType } : {};

            try {
                recorder = new MediaRecorder(stream, options);
            } catch (e) {
                recorder = new MediaRecorder(stream);
                currentMimeType = isIOS() ? 'audio/mp4' : 'audio/webm';
            }

            recorder.ondataavailable = e => chunks.push(e.data);

            recorder.onstop = () => {
                // Stop tracks now that we have all data
                if (mediaStream) mediaStream.getTracks().forEach(t => t.stop());

                const blobType = currentMimeType || (isIOS() ? 'audio/mp4' : 'audio/webm');
                recordedBlob = new Blob(chunks, { type: blobType });

                const audioURL = URL.createObjectURL(recordedBlob);

                $('#audio-player-container').html(`
                    <audio controls playsinline src="${audioURL}"></audio>
                `);

                $('#status').text('');

                // ✅ Re-enable typing option after recording fully stops
                $('#open-text-input').css({
                    pointerEvents: 'auto',
                    opacity: '1',
                    textDecoration: 'underline'
                });

                $('#next').show();
            };

            recorder.start();
            btn.addClass('recording').find('span').text('Stop Recording');
            $('#status').text('Recording... Speak now.');
            isRecording = true;

        }).catch(err => {
            alert('Microphone access denied. Please check your browser permissions.');
            console.error(err);

            // ✅ Re-enable typing if recording setup fails
            $('#open-text-input').css({
                pointerEvents: 'auto',
                opacity: '1',
                textDecoration: 'underline'
            });
        });
    });


    /* =========================
       TYPE INSTEAD HANDLER
    ========================= */
    $(document).on('click', '#open-text-input', function (e) {
        e.preventDefault();
        const textarea = $('#youmind-text-transcript');
        textarea.prop('hidden', false).show().focus();
        $('#next').hide();
        $('#text-status').text('Please write at least 50 words or 50 characters.');
    });

    /* =========================
       TEXT INPUT VALIDATION
    ========================= */
    $(document).on('input', '#youmind-text-transcript', function () {
        // Auto resize
        this.style.height = 'auto';
        this.style.height = (this.scrollHeight) + 'px';

        // Validation logic
        transcribedText = $(this).val().trim();
        const wordCount = transcribedText.split(/\s+/).filter(Boolean).length;
        const charCount = transcribedText.length;
        const meetsMin = wordCount >= 50 || charCount >= 50;

        if (meetsMin) {
            $('#next').show();
            $('#status').text('');
        } else {
            $('#next').hide();
            $('#text-status').text(`Please write at least 50 words or 50 characters (currently ${wordCount} words, ${charCount} chars).`);
        }
    });

    /* =========================
       FILE INPUT
    ========================= */
    $(document).on('change', '#audio-upload-input', function () {
        transcribedText = '';
        recordedBlob = null;
        $('#youmind-text-transcript').val('');

        const file = this.files[0];
        if (file) {
            $('#audio-player-container').html(
                `<audio controls playsinline src="${URL.createObjectURL(file)}"></audio>`
            );
            $('#next').show();
        }
    });

    /* =========================
       NEXT / UPLOAD
    ========================= */
    $(document).on('click', '#next', function () {
        const btn = $(this);
        const audioFile = $('#audio-upload-input')[0].files[0];

        const liveText = $('#youmind-text-transcript').val();
        if (liveText.trim().length > 0) {
            transcribedText = liveText.trim();
        }

        if (!audioFile && !recordedBlob && !transcribedText) {
            alert('Please record a response, upload an audio file, or ensure the transcribed text is not empty.');
            return;
        }

        btn.prop('disabled', true).text('Please wait…');

        const fd = new FormData();
        fd.append('action', 'youmind_upload');
        fd.append('question', step);
        fd.append('session', session);
        fd.append('_ajax_nonce', YOUMIND.nonce);

        if (recordedBlob) {
            let ext = getExtensionFromMime(recordedBlob.type);
            fd.append('audio', recordedBlob, `recording.${ext}`);
        } else if (audioFile) {
            fd.append('audio', audioFile, audioFile.name);
        }

        if (transcribedText) {
            fd.append('transcribed_text', transcribedText);
        }

        $('.youmind-upload-progress').show();

        $.ajax({
            url: YOUMIND.ajax,
            type: 'POST',
            data: fd,
            processData: false,
            contentType: false,
            success: res => {
                if (!res.success) {
                    alert('Upload failed. ' + (res.data.message || 'Please try again.'));
                    btn.prop('disabled', false).text('Next');
                    return;
                }
                step++;
                if (step <= questions.length) {
                    renderQuestion();
                } else {
                    const redirectUrl = res.data.redirect;
                    // All questions answered, now finalize the submission
                    $.ajax({
                        url: YOUMIND.ajax,
                        type: 'POST',
                        data: {
                            action: 'youmind_submission_complete',
                            session_id: session,
                            _ajax_nonce: YOUMIND.nonce
                        },
                        success: function (final_res) {
                            if (final_res.success) {
                                // Redirect ONLY after finalization is successful
                                window.location.href = redirectUrl || '/thank-you';
                            } else {
                                alert('Could not finalize submission. ' + (final_res.data.message || 'Please contact support.'));
                                btn.prop('disabled', false).text('Try Again');
                            }
                        },
                        error: function (xhr, status, error) {
                            let errorMessage = 'An error occurred while finalizing your submission. Please contact support.';
                            if (xhr.responseJSON && xhr.responseJSON.data && xhr.responseJSON.data.message) {
                                errorMessage = xhr.responseJSON.data.message;
                            }
                            alert(errorMessage);
                            console.error("AJAX Error:", status, error, xhr.responseText);
                            btn.prop('disabled', false).text('Try Again');
                        }
                    });
                }
            },
            error: function (xhr, status, error) {
                let errorMessage = 'An error occurred. Please try again.';
                if (xhr.responseJSON && xhr.responseJSON.data && xhr.responseJSON.data.message) {
                    errorMessage = xhr.responseJSON.data.message;
                }
                alert(errorMessage);
                console.error("AJAX Error:", status, error, xhr.responseText);
                btn.prop('disabled', false).text('Next');
            }
        });
    });

    /* =========================
       MODAL HANDLERS
    ========================= */
    $(document).on('click', '.youmind-mic-popup-btn', function (e) {
        e.preventDefault();
        $('#youmind-mic-modal').fadeIn(200);
    });

    $(document).on('click', '.youmind-mic-close-btn', function () {
        $('#youmind-mic-modal').fadeOut(200);
    });

    // Close modal when clicking outside content
    $(window).on('click', function (e) {
        if ($(e.target).is('#youmind-mic-modal')) {
            $('#youmind-mic-modal').fadeOut(200);
        }
    });

});
