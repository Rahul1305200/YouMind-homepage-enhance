/**
 * YouMind entrance animations — port of Youmind/asset/entrance.js
 * Supports original HTML selectors + YouMind toolkit New Footer (.ymct-nf).
 */
(function () {
	'use strict';

	var motion = window.matchMedia('(prefers-reduced-motion: reduce)');

	if (motion.matches || !('IntersectionObserver' in window)) {
		return;
	}

	function initEntrance() {
		var roots = document.querySelectorAll('[data-entrance-root]');
		if (!roots.length) {
			return;
		}

		var skip =
			'[data-node-id="I205:9724;22:3811"], [data-node-id="824:6381"], .category-controls, .site-header, .ymct-header, .mobile-nav, dialog, .home-carousel, .home-faq-answer, .hero-bg, .hero-rays, .hero-pattern, [role="status"], .form-status, [aria-hidden="true"], .ymct-home-hero .sc1, .ymct-home-hero .sc2, .ymct-home-hero .sc3, .ymct-home-hero .sc4, .ymct-home-hero .home-header-space, .ymct-home-hero .sc77, .ymct-home-hero .sc78, .ymct-home-hero .home-pagination, .ymct-home-hero .hh-carousel, .ymct-home-hero [data-hh-carousel], .ymct-home-hero .category-carousel, .ymct-home-hero .hh-chip, .ymct-split-hero .sh-carousel, .ymct-split-hero [data-sh-carousel], .ymct-split-hero .category-carousel, .ymct-split-hero .sh-chip, .ymct-split-hero .sh-rays, .ymct-split-hero .sh-pattern, .ymct-split-hero .sh-header-space, .ymct-plan-cards .pc-carousel, .ymct-plan-cards [data-pc-carousel], .ymct-plan-cards .category-carousel, .ymct-plan-cards .pc-chip, .ymct-plan-cards .pc-chip-label, .ymct-image-carts .ic-card-media, .ymct-image-carts .ic-card-image, .ymct-image-carts .ic-card-shape, .ymct-image-carts .ic-cta-icon, .ymct-image-carts .ic-cta-arrow-img, .ymct-core-equation .ceq-nav, .ymct-core-equation .ceq-nav-btn, .ymct-core-equation .ceq-progress, .ymct-core-equation [data-ceq-carousel], .ymct-feature-grid .fg-nav, .ymct-feature-grid .fg-nav-btn, .ymct-feature-grid .fg-progress, .ymct-feature-grid [data-fg-carousel], .ymct-video-testimonial .vt-nav, .ymct-video-testimonial .vt-nav-btn, .ymct-video-testimonial .vt-play, .ymct-video-testimonial .vt-modal, .ymct-video-testimonial .vt-modal-close, .ymct-video-testimonial [data-vt-modal], .ymct-podcasts-page .pp-play, .ymct-podcasts-page .pp-play-hit, .ymct-podcasts-page .pp-modal, .ymct-podcasts-page .pp-modal-close, .ymct-podcasts-page [data-pp-modal], .ymct-video-gallery .vg-feature, .ymct-video-gallery .vg-feature-copy, .ymct-video-gallery .vg-play-hit, .ymct-video-gallery .vg-modal, .ymct-video-gallery [data-vg-modal], [data-entrance-skip]';
		var candidates = new Set();

		roots.forEach(function (root) {
			root
				.querySelectorAll(
					'h1,h2,h3,h4,p,img,a,button,summary,form,.home-faq-question,.footer-col,.footer-brand'
				)
				.forEach(function (el) {
					if (
						el.closest(skip) ||
						/* Parent templates should not leave Home Hero stuck at opacity 0. */
						(el.closest('.ymct-home-hero') && !root.classList.contains('ymct-home-hero')) ||
						(el.closest('button') && !el.matches('button')) ||
						(el.closest('.home-faq-question') !== null &&
							!el.matches('.home-faq-question'))
					) {
						return;
					}
					/* New Footer view.js owns menu/legal link animation. */
					if (
						el.matches(
							'.footer-links a, .ymct-nf__links a, .legal a, .ymct-nf__legal a, a.ymct-nf__link, a.ymct-nf__legal-link'
						)
					) {
						return;
					}
					if (
						el.matches('img') &&
						!el.closest('.site-footer') &&
						!el.closest('.ymct-nf') &&
						el.getBoundingClientRect().width < 100
					) {
						return;
					}
					if (el.closest('.home-link') && !el.matches('.home-link')) {
						return;
					}
					candidates.add(el);
				});
		});

		var nodes = Array.prototype.filter.call(Array.from(candidates), function (el) {
			var parent = el.parentElement;
			while (parent) {
				if (candidates.has(parent)) {
					return false;
				}
				parent = parent.parentElement;
			}
			return true;
		});

		if (!nodes.length) {
			return;
		}

		var timers = new Set();
		var observer;

		function reveal(el) {
			observer.unobserve(el);
			el.classList.add('entrance-visible');
			var delay = parseFloat(el.style.getPropertyValue('--entrance-delay')) || 0;
			var duration = el.closest('.ymct-faq-hero, .ymct-faq-accordion') ? 1300 : 750;
			var timer = setTimeout(function () {
				el.classList.remove('entrance-pending', 'entrance-visible');
				el.style.removeProperty('--entrance-delay');
				timers.delete(timer);
			}, duration + delay * 1000);
			timers.add(timer);
		}

		observer = new IntersectionObserver(
			function (entries) {
				entries.forEach(function (entry) {
					/*
					 * Reveal on intersection alone. Gating this on a non-zero
					 * getBoundingClientRect().width used to strand elements at
					 * opacity 0 forever: an element that is already intersecting
					 * but measures 0 wide (layout not settled, responsive variant
					 * swapping in, tab restored from background) was neither
					 * revealed nor unobserved, and the observer never fires again
					 * for an element whose intersection state does not change.
					 */
					if (entry.isIntersecting) {
						reveal(entry.target);
					}
				});
			},
			{ threshold: 0.06, rootMargin: '0px 0px -30px 0px' }
		);

		nodes.forEach(function (el) {
			var rect = el.getBoundingClientRect();
			/*
			 * Hidden responsive copies have no box yet. Marking them pending
			 * would leave them invisible if a media query shows them later.
			 * Anything already on screen stays in its designed state — hiding
			 * it and fading it back is the blink on every reload.
			 */
			if (!rect.width || !rect.height) {
				return;
			}
			if (rect.bottom > 0 && rect.top < window.innerHeight) {
				return;
			}

			el.classList.add('entrance-pending');

			/* Stagger each menu / legal link — same as HTML entrance.js */
			if (
				el.matches(
					'.footer-links a, .site-footer .legal a, .ymct-nf .footer-links a, .ymct-nf .legal a, .ymct-nf__link, .ymct-nf__legal-link'
				)
			) {
				var index = Array.prototype.indexOf.call(el.parentElement.children, el);
				el.style.setProperty('--entrance-delay', Math.min(index, 6) * 0.06 + 's');
			}

			observer.observe(el);
		});

		/*
		 * Backstop: nothing may stay invisible. If a node is still pending once
		 * the page has settled and it is actually on screen, clear it outright.
		 */
		setTimeout(function () {
			nodes.forEach(function (el) {
				if (!el.classList.contains('entrance-pending')) {
					return;
				}
				var rect = el.getBoundingClientRect();
				if (rect.width && rect.top < window.innerHeight && rect.bottom > 0) {
					reveal(el);
				}
			});
		}, 5000);

		function stop() {
			observer.disconnect();
			timers.forEach(clearTimeout);
			timers.clear();
			nodes.forEach(function (el) {
				el.classList.remove('entrance-pending', 'entrance-visible');
				el.style.removeProperty('--entrance-delay');
			});
		}

		motion.addEventListener('change', function (event) {
			if (event.matches) {
				stop();
			}
		});
		window.addEventListener('beforeprint', stop);
	}

	if (document.readyState === 'loading') {
		document.addEventListener('DOMContentLoaded', initEntrance);
	} else {
		initEntrance();
	}
})();
