/* MindScale theme front-end script. */
(function () {
	'use strict';

	document.addEventListener('DOMContentLoaded', function () {
		// Mobile menu toggle.
		var nav = document.querySelector('.mindscale-main-nav');
		var btn = document.querySelector('.mindscale-menu-toggle');
		if (nav && btn) {
			btn.addEventListener('click', function () {
				var open = nav.classList.toggle('is-open');
				btn.setAttribute('aria-expanded', open ? 'true' : 'false');
			});
		}
	});
})();
