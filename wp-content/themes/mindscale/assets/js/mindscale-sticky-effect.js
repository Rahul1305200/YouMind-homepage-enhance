(function () {
	'use strict';

	function applyStickyFallback() {
		var adminBar = document.getElementById('wpadminbar');
		var adminOffset = adminBar ? adminBar.offsetHeight : 0;
		document.documentElement.style.setProperty('--mindscale-adminbar-offset', adminOffset + 'px');

		var stickyHeaders = document.querySelectorAll('.mindscale-theme-header-builder .mindscale-sticky-effect-yes');
		if (!stickyHeaders.length) {
			return;
		}

		stickyHeaders.forEach(function (el) {
			var parent = el.parentNode;
			if (!parent) {
				return;
			}

			// Keep layout height so fixed header does not overlap content jump.
			var placeholder = el.previousElementSibling;
			if (!placeholder || !placeholder.classList.contains('mindscale-sticky-placeholder')) {
				placeholder = document.createElement('div');
				placeholder.className = 'mindscale-sticky-placeholder';
				parent.insertBefore(placeholder, el);
			}

			var computed = window.getComputedStyle(el);
			var zIndex = computed.getPropertyValue('--mindscale-sticky-zindex').trim() || '20';

			placeholder.style.height = el.getBoundingClientRect().height + 'px';
			el.style.position = 'fixed';
			el.style.left = '0';
			el.style.right = '0';
			el.style.width = '100%';
			el.style.top = 'calc(var(--mindscale-sticky-top, 0px) + var(--mindscale-adminbar-offset, 0px))';
			el.style.zIndex = zIndex;
		});
	}

	if (document.readyState === 'loading') {
		document.addEventListener('DOMContentLoaded', applyStickyFallback);
	} else {
		applyStickyFallback();
	}

	window.addEventListener('resize', applyStickyFallback);
})();
