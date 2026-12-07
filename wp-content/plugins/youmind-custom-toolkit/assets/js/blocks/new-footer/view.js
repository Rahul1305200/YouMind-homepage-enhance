/**
 * New Footer — menu link entrance animation (matches about-us.html entrance.js).
 * This file owns .footer-links a / .legal a animation so it always runs.
 */
(function () {
	'use strict';

	var motion = window.matchMedia('(prefers-reduced-motion: reduce)');
	if (motion.matches || !('IntersectionObserver' in window)) {
		return;
	}

	var LINK_SEL = '.footer-links a, .ymct-nf__links a, .legal a, .ymct-nf__legal a, a.ymct-nf__link, a.ymct-nf__legal-link';

	function staggerDelay(el) {
		var parent = el.parentElement;
		if (!parent) {
			return '0s';
		}
		var index = Array.prototype.indexOf.call(parent.children, el);
		return Math.min(Math.max(index, 0), 6) * 0.06 + 's';
	}

	function prepare(el) {
		el.classList.remove('entrance-visible');
		el.classList.add('entrance-pending');
		el.style.setProperty('--entrance-delay', staggerDelay(el));
	}

	function reveal(el) {
		el.classList.add('entrance-visible');
		var delay = parseFloat(el.style.getPropertyValue('--entrance-delay')) || 0;
		window.setTimeout(function () {
			el.classList.remove('entrance-pending', 'entrance-visible');
			el.style.removeProperty('--entrance-delay');
		}, 750 + delay * 1000);
	}

	function bindFooter(footer) {
		if (!footer || footer.getAttribute('data-ymct-nf-anim') === '1') {
			return;
		}
		footer.setAttribute('data-ymct-nf-anim', '1');

		var links = footer.querySelectorAll(LINK_SEL);
		if (!links.length) {
			return;
		}

		Array.prototype.forEach.call(links, function (el) {
			var rect = el.getBoundingClientRect();
			if (!rect.width || !rect.height) {
				return;
			}
			if (rect.bottom > 0 && rect.top < window.innerHeight) {
				return;
			}
			prepare(el);
		});

		var linkObserver = new IntersectionObserver(
			function (entries) {
				entries.forEach(function (entry) {
					if (!entry.isIntersecting) {
						return;
					}
					var el = entry.target;
					if (!el.classList.contains('entrance-pending')) {
						return;
					}
					linkObserver.unobserve(el);
					/* Double rAF so opacity:0 paints before transition to visible */
					window.requestAnimationFrame(function () {
						window.requestAnimationFrame(function () {
							reveal(el);
						});
					});
				});
			},
			{ threshold: 0.06, rootMargin: '0px 0px -30px 0px' }
		);

		Array.prototype.forEach.call(links, function (el) {
			linkObserver.observe(el);
		});
	}

	function run() {
		document.querySelectorAll('.ymct-new-footer .ymct-nf, footer.ymct-nf').forEach(bindFooter);
	}

	function boot() {
		run();
		/* HF footer can inject late — retry briefly */
		window.setTimeout(run, 50);
		window.setTimeout(run, 300);
	}

	if (document.readyState === 'loading') {
		document.addEventListener('DOMContentLoaded', boot);
	} else {
		boot();
	}
	window.addEventListener('load', run);
})();
