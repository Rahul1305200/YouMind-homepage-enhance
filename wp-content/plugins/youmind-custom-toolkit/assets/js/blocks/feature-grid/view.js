/**
 * Feature Grid — mobile pathways carousel (prev/next + progress).
 */
(function () {
	'use strict';

	function stepFor(track) {
		var card = track.querySelector('.fg-card');
		if (!card) {
			return 321;
		}
		var styles = window.getComputedStyle(track);
		var gap = parseFloat(styles.columnGap || styles.gap) || 16;
		return Math.round(card.getBoundingClientRect().width + gap);
	}

	function scrollLoop(track, dir, step) {
		var max = Math.max(0, track.scrollWidth - track.clientWidth);
		if (max <= 2 || !dir) {
			return;
		}
		var left = track.scrollLeft;
		if (dir > 0 && left >= max - 2) {
			track.scrollTo({ left: 0, behavior: 'smooth' });
			return;
		}
		if (dir < 0 && left <= 2) {
			track.scrollTo({ left: max, behavior: 'smooth' });
			return;
		}
		track.scrollBy({ left: dir * step, behavior: 'smooth' });
	}

	function update(root, track) {
		var max = Math.max(0, track.scrollWidth - track.clientWidth);
		var left = track.scrollLeft;
		var idle = max <= 0;
		var prev = root.querySelector('[data-fg-dir="-1"]');
		var next = root.querySelector('[data-fg-dir="1"]');
		var bar = root.querySelector('[data-fg-progress-bar]');

		if (prev) {
			prev.disabled = idle;
			prev.setAttribute('aria-disabled', idle ? 'true' : 'false');
			prev.classList.toggle('is-disabled', idle);
		}
		if (next) {
			next.disabled = idle;
			next.setAttribute('aria-disabled', idle ? 'true' : 'false');
			next.classList.toggle('is-disabled', idle);
		}
		if (bar) {
			var thumb = max > 0 ? Math.max(28, Math.round((track.clientWidth / track.scrollWidth) * 100)) : 100;
			var travel = Math.max(0, 100 - thumb);
			var ratio = max > 0 ? left / max : 0;
			bar.style.width = thumb + '%';
			bar.style.left = Math.round(ratio * travel) + '%';
		}
	}

	function bind(root) {
		var track = root.querySelector('[data-fg-carousel]');
		if (!track) {
			return;
		}

		root.querySelectorAll('[data-fg-dir]').forEach(function (btn) {
			btn.addEventListener('click', function () {
				var dir = parseInt(btn.getAttribute('data-fg-dir'), 10) || 0;
				scrollLoop(track, dir, stepFor(track));
			});
		});

		var onScroll = function () {
			update(root, track);
		};
		track.addEventListener('scroll', onScroll, { passive: true });
		track.addEventListener('wheel', function (e) {
			if (track.scrollWidth <= track.clientWidth + 2) {
				return;
			}
			if (Math.abs(e.deltaY) <= Math.abs(e.deltaX)) {
				return;
			}
			var scroller = document.scrollingElement || document.documentElement;
			e.preventDefault();
			scroller.scrollTop += e.deltaY;
		}, { passive: false });
		window.addEventListener('resize', onScroll);
		update(root, track);
	}

	function init() {
		document.querySelectorAll('.ymct-feature-grid').forEach(bind);
	}

	if (document.readyState === 'loading') {
		document.addEventListener('DOMContentLoaded', init);
	} else {
		init();
	}
})();
