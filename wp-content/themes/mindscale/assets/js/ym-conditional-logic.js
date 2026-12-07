/* ============================================================
   YOUMIND — Area of Interest Conditional Logic
   ============================================================
   WHERE TO ADD THIS:
   Option A: Appearance → Customize → Additional CSS / JS
   Option B: Paste inside <script> tags in your theme's footer
   Option C: Use a plugin like "Insert Headers and Footers"
             and add to the Footer Scripts section
   ------------------------------------------------------------
   Six offerings are handled here. Five of them show the full
   enquiry form with their own labels, placeholders, size options
   and challenge options; "Personal Bespoke" swaps the submit
   button for a redirect link instead.

   To add another offering later: add the option to the CF7
   [select* area-of-interest] tag, then add one entry with the
   same exact text to sizeOptions, challengeOptions and labelSets
   below. Nothing else needs touching.
   ============================================================ */

document.addEventListener('DOMContentLoaded', function () {

  /* ── Cache DOM references ── */
  var areaSelect        = document.getElementById('area-of-interest');
  var conditionalFields = document.getElementById('ym-conditional-fields');
  var emailLabel        = document.getElementById('ym-email-label');
  var sizeLabel         = document.getElementById('ym-size-label');
  var partnersLabel     = document.getElementById('ym-partners-label');
  var challengeSelect   = document.getElementById('primary-challenge');
  var sizeSelect        = document.getElementById('company-size');
  var submitWrap        = document.getElementById('ym-submit-wrap');
  var disclaimer        = document.getElementById('ym-disclaimer');

  /* Input fields for placeholder swapping (CF7 generates name attributes) */
  var emailInput    = document.querySelector('input[name="corporate-email"]');
  var partnersInput = document.querySelector('input[name="coaching-partner"]');
  var notesInput    = document.querySelector('textarea[name="call-notes"]');

  /* Offering-specific extra field rows, matched on their data-area value */
  var areaFieldBlocks = document.querySelectorAll('.ym-lf-area-fields');

  /* Bail out if form not on this page */
  if (!areaSelect) return;

  /* ── Size dropdown option sets (first entry = placeholder) ── */
  var sizeOptions = {
    'Organizational Performance': [
      'Select size',
      '1–50 employees',
      '51–200 employees',
      '201–500 employees',
      '500+ employees'
    ],
    'Hospitality': [
      'Select size',
      'Single property',
      '2–5 properties',
      '6–20 properties',
      '20+ properties / group'
    ],
    'Healthcare': [
      'Select size',
      'Single clinic or practice',
      '2–10 facilities',
      'Regional health system',
      'National / multi-state system'
    ],
    'Elite Athletics': [
      'Select size',
      'Under 25 athletes',
      '25–75 athletes',
      '75–200 athletes',
      '200+ athletes / multi-team'
    ],
    'Defense & Tactical': [
      'Select size',
      'Under 100 personnel',
      '100–500 personnel',
      '500–2,000 personnel',
      '2,000+ personnel'
    ]
  };

  /* ── Primary objective / challenge option sets ── */
  var challengeOptions = {
    'Organizational Performance': [
      'Select your primary challenge',
      'Executive Burnout',
      'Retention & Turnover',
      'Workforce Resilience',
      'General Cultural Audit'
    ],
    'Hospitality': [
      'Select your primary challenge',
      'Guest Sleep Optimization',
      'Premium Amenity Creation',
      'First Night Effect Mitigation',
      'Spa & Wellness Differentiation'
    ],
    'Healthcare': [
      'Select your primary challenge',
      'Clinical Adjunct Therapy',
      'Patient Engagement & Adherence',
      'Clinical Pilot or Research Study',
      'Rehabilitation & Recovery Support',
      'Clinician Burnout & Retention'
    ],
    'Elite Athletics': [
      'Select your primary challenge',
      'Athlete Recovery Time',
      'CNS Fatigue Management',
      'Sleep Quality & Travel Recovery',
      'Readiness Monitoring',
      'Injury Risk Reduction'
    ],
    'Defense & Tactical': [
      'Select your primary challenge',
      'Operator Cognitive Readiness',
      'Post-Deployment Transition',
      'Sleep & Recovery Under Load',
      'Unit Resilience & Retention',
      'Adjunct to Existing VA Care'
    ]
  };

  /* ── Label + Placeholder sets ── */
  var labelSets = {
    'Organizational Performance': {
      email:       'CORPORATE EMAIL',
      emailPH:     'you@company.com',
      size:        'COMPANY SIZE',
      partners:    'Current L&D or Executive Coaching Partners (Optional)',
      partnersPH:  'e.g., McKinsey, BetterUp, internal L&D team',
      notesPH:     'Cohort size, regions, timeline pressures'
    },
    'Hospitality': {
      email:       'WORK EMAIL',
      emailPH:     'you@property.com',
      size:        'PROPERTY / PORTFOLIO SIZE',
      partners:    'Current Spa or Wellness Partners (Optional)',
      partnersPH:  'e.g., Four Seasons Spa, Marriott Wellness, in-house spa team',
      notesPH:     'Property count, guest volume, seasonal considerations'
    },
    'Healthcare': {
      email:       'WORK EMAIL',
      emailPH:     'you@health-system.org',
      size:        'HEALTH SYSTEM SIZE',
      partners:    'Current Digital Health or Care Partners (Optional)',
      partnersPH:  'e.g., Epic, Cerner, digital therapeutics vendor',
      notesPH:     'Patient population, care setting, IRB or pilot timelines'
    },
    'Elite Athletics': {
      email:       'WORK EMAIL',
      emailPH:     'you@club.com',
      size:        'ROSTER SIZE',
      partners:    'Current Sports Science or Recovery Partners (Optional)',
      partnersPH:  'e.g., Catapult, WHOOP, in-house S&C staff',
      notesPH:     'Squad size, competition calendar, travel load'
    },
    'Defense & Tactical': {
      email:       'OFFICIAL EMAIL',
      emailPH:     'you@agency.gov',
      size:        'UNIT / PERSONNEL SIZE',
      partners:    'Current Readiness or Medical Support Partners (Optional)',
      partnersPH:  'e.g., VA programs, unit medical staff, performance contractors',
      notesPH:     'Unit type, deployment cycle, operational constraints'
    }
  };

  /* ── Legacy option names ──
     "Hospitality & Healthcare" was one combined option before Healthcare
     became its own offering. Mapping it here means this script works whether
     the CF7 form has been updated yet or not, so the two can be deployed in
     either order without the form breaking in between. */
  var legacyAreas = {
    'Hospitality & Healthcare': 'Hospitality'
  };

  function resolveArea(value) {
    return legacyAreas[value] || value;
  }

  /* ── Helper: rebuild <select> options ── */
  function rebuildOptions(selectEl, options) {
    if (!selectEl || !options) return;
    selectEl.innerHTML = '';
    options.forEach(function (text, i) {
      var opt = document.createElement('option');
      opt.value = i === 0 ? '' : text;   /* first option = placeholder */
      opt.textContent = text;
      if (i === 0) opt.disabled = true;
      selectEl.appendChild(opt);
    });
    selectEl.selectedIndex = 0;
  }

  /* ── Helper: show only the extra fields belonging to the chosen offering ──
     Blocks that do not match are cleared as well as hidden, so something typed
     under one offering can never be submitted under another.
     Their inputs are made required only while visible, and only in the browser.
     The matching CF7 tags are deliberately NOT marked required, because CF7
     validates every tag server-side no matter what the page is showing, so a
     required-but-hidden tag would reject the whole submission. */
  function applyAreaFields(area) {
    areaFieldBlocks.forEach(function (block) {
      var match = block.getAttribute('data-area') === area;
      block.style.display = match ? '' : 'none';

      block.querySelectorAll('input, select, textarea').forEach(function (el) {
        if (match) {
          el.required = true;
          el.setAttribute('aria-required', 'true');
          return;
        }
        el.required = false;
        el.removeAttribute('aria-required');
        if ('SELECT' === el.tagName) {
          el.selectedIndex = 0;
        } else {
          el.value = '';
        }
      });
    });
  }

  /* ── Helper: toggle required attributes inside hidden section ── */
  function toggleRequired(container, state) {
    var inputs = container.querySelectorAll('input, select, textarea');
    inputs.forEach(function (el) {
      if (state) {
        if (el.dataset.wasRequired === 'true') {
          el.setAttribute('aria-required', 'true');
          el.required = true;
        }
      } else {
        /* Remember which ones were required */
        if (el.required || el.getAttribute('aria-required') === 'true') {
          el.dataset.wasRequired = 'true';
        }
        el.removeAttribute('aria-required');
        el.required = false;
      }
    });
  }

  /* ── Store original submit button ── */
  var originalSubmitHTML = submitWrap.innerHTML;

  /* ── Main handler ── */
  function handleAreaChange() {
    var value = resolveArea(areaSelect.value);

    /* ---------- Personal Bespoke ---------- */
    if (value === 'Personal Bespoke') {
      conditionalFields.style.display = 'none';
      toggleRequired(conditionalFields, false);
      applyAreaFields('');

      /* Replace submit with redirect link styled as button */
      submitWrap.innerHTML =
        '<a href="https://www.youmind.org/bespoke" ' +
        'class="ym-lf-submit ym-lf-submit--link" ' +
        'target="_self">' +
        'Explore Personal Bespoke →</a>';

      disclaimer.style.display = 'none';
      return;
    }

    /* ---------- Every offering that uses the full form ---------- */
    if (labelSets[value]) {
      conditionalFields.style.display = '';
      toggleRequired(conditionalFields, true);

      /* Restore original submit if it was replaced */
      if (!submitWrap.querySelector('input[type="submit"]')) {
        submitWrap.innerHTML = originalSubmitHTML;
      }
      disclaimer.style.display = '';

      /* Update labels */
      var labels = labelSets[value];
      if (emailLabel)    emailLabel.textContent = labels.email;
      if (sizeLabel)     sizeLabel.textContent  = labels.size;
      if (partnersLabel) partnersLabel.textContent = labels.partners;

      /* Update placeholders */
      if (emailInput)    emailInput.placeholder    = labels.emailPH;
      if (partnersInput) partnersInput.placeholder = labels.partnersPH;
      if (notesInput)    notesInput.placeholder    = labels.notesPH;

      /* Rebuild the size + challenge dropdowns */
      rebuildOptions(sizeSelect, sizeOptions[value]);
      rebuildOptions(challengeSelect, challengeOptions[value]);

      /* Show this offering's own extra fields, clear every other set */
      applyAreaFields(value);
      return;
    }

    /* ---------- Default / placeholder selected ---------- */
    conditionalFields.style.display = 'none';
    toggleRequired(conditionalFields, false);
    applyAreaFields('');
    if (!submitWrap.querySelector('input[type="submit"]')) {
      submitWrap.innerHTML = originalSubmitHTML;
    }
    disclaimer.style.display = 'none';
  }

  /* ── Bind & initialise ── */
  areaSelect.addEventListener('change', handleAreaChange);

  /* Hide fields until user picks an area */
  conditionalFields.style.display = 'none';
  disclaimer.style.display = 'none';
  applyAreaFields('');

});
