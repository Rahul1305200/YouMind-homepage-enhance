/**
 * Home Hero — measure header overlay offset + category carousel.
 */
(function () {
	'use strict';

	var motion = window.matchMedia('(prefers-reduced-motion: reduce)');

	function headerEl() {
		return document.querySelector('.ymct-site-header') || document.querySelector('.ymct-header');
	}

	function measureHeader(root) {
		var wrap = document.querySelector('.ymct-site-header');
		var inner = document.querySelector('.ymct-header');
		var height = 0;
		if (wrap) {
			height = Math.max(height, wrap.getBoundingClientRect().height);
		}
		if (inner) {
			height = Math.max(height, inner.getBoundingClientRect().height);
		}
		height = Math.round(height);
		if (height < 1) {
			return;
		}
		root.style.setProperty('--ymct-home-hero-header-offset', height + 'px');
	}

	function watchHeader(root) {
		measureHeader(root);

		var header = headerEl();
		if (header && typeof ResizeObserver !== 'undefined') {
			var ro = new ResizeObserver(function () {
				measureHeader(root);
			});
			ro.observe(header);
		}

		window.addEventListener('resize', function () {
			measureHeader(root);
		});
	}

	function initCarousel(viewport) {
		if (!viewport || viewport.classList.contains('category-carousel')) {
			return;
		}

		var items = Array.prototype.slice.call(viewport.children).filter(function (el) {
			return el.querySelector('p');
		});
		if (items.length < 2) {
			return;
		}

		var group = document.createElement('div');
		group.className = 'category-group';
		items.forEach(function (el) {
			el.classList.remove('entrance-pending', 'entrance-visible');
			el.querySelectorAll('.entrance-pending, .entrance-visible').forEach(function (node) {
				node.classList.remove('entrance-pending', 'entrance-visible');
				node.style.removeProperty('--entrance-delay');
			});
			el.style.removeProperty('--entrance-delay');
			group.append(el);
		});

		function clone() {
			var copy = group.cloneNode(true);
			copy.setAttribute('aria-hidden', 'true');
			copy.querySelectorAll('[id],[data-node-id]').forEach(function (el) {
				el.removeAttribute('id');
				el.removeAttribute('data-node-id');
			});
			copy.querySelectorAll('a').forEach(function (el) {
				el.tabIndex = -1;
			});
			copy.querySelectorAll('.entrance-pending, .entrance-visible').forEach(function (el) {
				el.classList.remove('entrance-pending', 'entrance-visible');
				el.style.removeProperty('--entrance-delay');
			});
			return copy;
		}

		var track = document.createElement('div');
		track.className = 'category-track';
		track.append(clone(), group, clone());
		viewport.replaceChildren(track);
		viewport.classList.add('category-carousel');
		viewport.tabIndex = 0;
		viewport.setAttribute('role', 'region');
		viewport.setAttribute(
			'aria-label',
			'Explore YouMind categories. Swipe or use arrow keys to scroll.'
		);

		var cycle = 0;
		var offset = 0;
		var frame = 0;
		var last = 0;
		var visible = true;
		var dragging = false;
		var paused = motion.matches;
		var hovering = false;
		var pointerId = null;
		var pointerType = '';
		var wrapping = false;
		var settleTimer = 0;

		function canRun() {
			return visible && !document.hidden && !dragging && !paused && !hovering && cycle > 0;
		}

		function pauseForHover() {
			hovering = true;
			if (frame) {
				cancelAnimationFrame(frame);
				frame = 0;
			}
			last = 0;
		}

		function start() {
			if (!frame && canRun()) {
				last = 0;
				frame = requestAnimationFrame(tick);
			}
		}

		function tick(time) {
			frame = 0;
			if (!canRun()) {
				return;
			}
			if (last) {
				offset += Math.min(time - last, 64) * 0.028;
			}
			last = time;
			if (offset >= cycle * 2) {
				offset -= cycle;
			}
			viewport.scrollLeft = offset;
			frame = requestAnimationFrame(tick);
		}

		function wrapOffset() {
			if (!cycle) {
				return;
			}
			var next = offset;
			var guard = 0;
			while (next < cycle * 0.5 && guard < 4) {
				next += cycle;
				guard += 1;
			}
			while (next > cycle * 2.5 && guard < 8) {
				next -= cycle;
				guard += 1;
			}
			if (next === offset) {
				return;
			}
			offset = next;
			wrapping = true;
			viewport.scrollLeft = offset;
			requestAnimationFrame(function () {
				wrapping = false;
			});
		}

		function settle() {
			if (pointerId !== null) {
				return;
			}
			dragging = false;
			offset = viewport.scrollLeft;
			wrapOffset();
			start();
		}

		function scheduleSettle() {
			clearTimeout(settleTimer);
			settleTimer = setTimeout(settle, 180);
		}

		viewport.addEventListener('pointerenter', function (event) {
			if (event.pointerType === 'touch') {
				return;
			}
			pauseForHover();
		});
		viewport.addEventListener('pointerleave', function (event) {
			if (event.pointerType === 'touch' || pointerId !== null || dragging) {
				return;
			}
			hovering = false;
			offset = viewport.scrollLeft;
			start();
		});

		viewport.addEventListener('pointerdown', function (event) {
			if (pointerId !== null) {
				return;
			}
			pointerId = event.pointerId;
			pointerType = event.pointerType || '';
			dragging = true;
			if (frame) {
				cancelAnimationFrame(frame);
				frame = 0;
			}
			last = 0;
			clearTimeout(settleTimer);
			offset = viewport.scrollLeft;
		});

		function onPointerEnd(event) {
			if (pointerId === null || !event || event.pointerId !== pointerId) {
				return;
			}
			pointerId = null;
			if (pointerType === 'touch') {
				scheduleSettle();
				return;
			}
			settle();
		}
		viewport.addEventListener('pointerup', onPointerEnd);
		viewport.addEventListener('pointercancel', onPointerEnd);
		window.addEventListener('pointerup', onPointerEnd);
		window.addEventListener('pointercancel', onPointerEnd);

		viewport.addEventListener(
			'scroll',
			function () {
				if (wrapping || !dragging) {
					return;
				}
				offset = viewport.scrollLeft;
				if (pointerType === 'touch') {
					if (offset < cycle * 0.5 || offset > cycle * 2.5) {
						wrapOffset();
					}
					scheduleSettle();
					return;
				}
				wrapOffset();
			},
			{ passive: true }
		);

		if ('onscrollend' in window) {
			viewport.addEventListener('scrollend', function () {
				if (pointerType === 'touch' && pointerId === null && dragging) {
					clearTimeout(settleTimer);
					settle();
				}
			});
		}

		viewport.addEventListener('keydown', function (event) {
			if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
				event.preventDefault();
				offset = viewport.scrollLeft + (event.key === 'ArrowRight' ? 220 : -220);
				viewport.scrollLeft = offset;
				wrapOffset();
				start();
			}
		});

		if (typeof ResizeObserver !== 'undefined') {
			var resize = new ResizeObserver(function () {
				if (dragging || pointerId !== null) {
					return;
				}
				var next = group.getBoundingClientRect().width;
				if (!next || (cycle && Math.abs(next - cycle) < 1)) {
					return;
				}
				var progress = cycle ? (offset % cycle) / cycle : 0;
				cycle = next;
				offset = cycle * (1 + progress);
				wrapping = true;
				viewport.scrollLeft = offset;
				requestAnimationFrame(function () {
					wrapping = false;
				});
				start();
			});
			resize.observe(group);
		}

		if (typeof IntersectionObserver !== 'undefined') {
			var observer = new IntersectionObserver(function (entries) {
				visible = entries[0].isIntersecting;
				start();
			});
			observer.observe(viewport);
		}

		document.addEventListener('visibilitychange', start);
		if (motion.addEventListener) {
			motion.addEventListener('change', function (event) {
				paused = event.matches;
				start();
			});
		}
	}

	function initRoot(root) {
		if (root.getAttribute('data-hh-ready') !== '1') {
			root.setAttribute('data-hh-ready', '1');
			watchHeader(root);
		}
		root.querySelectorAll('[data-hh-carousel]').forEach(initCarousel);
	}

	function boot() {
		document.querySelectorAll('.ymct-home-hero').forEach(initRoot);
	}

	if (document.readyState === 'loading') {
		document.addEventListener('DOMContentLoaded', boot);
	} else {
		boot();
	}

	/* The block editor inserts the hero after this script has already run. */
	if (typeof MutationObserver !== 'undefined' && document.documentElement) {
		var scheduled = false;
		function hasFreshHero(node) {
			if (!node || node.nodeType !== 1) {
				return false;
			}
			if (node.matches && node.matches('.ymct-home-hero, [data-hh-carousel]')) {
				return true;
			}
			return !!(node.querySelector && node.querySelector('[data-hh-carousel]:not(.category-carousel)'));
		}
		var observer = new MutationObserver(function (mutations) {
			var fresh = false;
			for (var i = 0; i < mutations.length && !fresh; i++) {
				var added = mutations[i].addedNodes;
				for (var j = 0; j < added.length; j++) {
					if (hasFreshHero(added[j])) {
						fresh = true;
						break;
					}
				}
			}
			if (!fresh || scheduled) {
				return;
			}
			scheduled = true;
			window.requestAnimationFrame(function () {
				scheduled = false;
				boot();
			});
		});
		observer.observe(document.documentElement, { childList: true, subtree: true });
	}
})();
