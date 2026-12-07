/**
 * YouMind Header — frontend interactions (mega menus + mobile drawer).
 */
(function () {
	'use strict';

	function initHeader(root) {
		if (!root || root.dataset.ymctReady === '1') {
			return;
		}
		root.dataset.ymctReady = '1';

		var nav = root.querySelector('.ymct-nav');
		if (!nav) {
			return;
		}

		var isCompactNav = function () {
			return window.matchMedia('(max-width: 900px)').matches;
		};

		var megas = [];

		function closeAllExcept(keep) {
			megas.forEach(function (m) {
				if (m !== keep) {
					m.closeNow();
				}
			});
		}

		root.querySelectorAll('[data-ymct-mega-trigger]').forEach(function (trigger) {
			var menu = trigger.querySelector('[data-ymct-mega-menu]');
			var btn = trigger.querySelector('.ymct-nav-link--btn');
			if (!menu || !btn) {
				return;
			}

			var closeTimer;
			var api = { closeNow: function () {} };

			var place = function () {
				if (isCompactNav()) {
					menu.style.top = '';
					menu.style.left = '';
					menu.style.right = '';
					return;
				}
				var navRect = nav.getBoundingClientRect();
				var trigRect = trigger.getBoundingClientRect();
				menu.style.top = navRect.bottom - trigRect.top + 16 + 'px';
				menu.style.left = '50%';
				menu.style.right = 'auto';
			};

			var closeNow = function () {
				clearTimeout(closeTimer);
				trigger.classList.remove('is-open');
				btn.classList.remove('is-open');
				btn.setAttribute('aria-expanded', 'false');
				menu.classList.remove('is-open');
			};
			api.closeNow = closeNow;

			var open = function () {
				if (isCompactNav()) {
					return;
				}
				clearTimeout(closeTimer);
				closeAllExcept(api);
				place();
				menu.hidden = false;
				trigger.classList.add('is-open');
				btn.classList.add('is-open');
				btn.setAttribute('aria-expanded', 'true');
				menu.classList.add('is-open');
			};

			var closeSoon = function () {
				clearTimeout(closeTimer);
				closeTimer = setTimeout(closeNow, 80);
			};

			trigger.addEventListener('mouseenter', function () {
				if (!isCompactNav()) {
					open();
				}
			});
			trigger.addEventListener('mouseleave', function () {
				if (!isCompactNav()) {
					closeSoon();
				}
			});
			menu.addEventListener('mouseenter', function () {
				if (!isCompactNav()) {
					open();
				}
			});
			menu.addEventListener('mouseleave', function () {
				if (!isCompactNav()) {
					closeSoon();
				}
			});
			btn.addEventListener('click', function (e) {
				var href = btn.getAttribute('href') || '';
				if (btn.tagName === 'A' && href && href !== '#') {
					return;
				}
				e.preventDefault();
				e.stopPropagation();
				if (isCompactNav()) {
					return;
				}
				if (trigger.classList.contains('is-open')) {
					closeNow();
				} else {
					open();
				}
			});
			window.addEventListener('resize', function () {
				if (isCompactNav()) {
					menu.style.top = '';
					menu.style.left = '';
					closeNow();
				} else if (trigger.classList.contains('is-open')) {
					place();
				}
			});

			megas.push(api);
		});

		/* Mobile drawer — keep wiring even if some nodes are missing mid-edit */
		var openBtn = root.querySelector('[data-ymct-drawer-open]');
		var closeBtn = root.querySelector('[data-ymct-drawer-close]');
		var drawer = root.querySelector('.ymct-mobile-drawer');
		var backdrop = root.querySelector('.ymct-drawer-backdrop');
		if (openBtn && drawer && backdrop) {
			var accordionItems = Array.prototype.slice.call(
				drawer.querySelectorAll('.ymct-mobile-acc')
			);

			var setAccOpen = function (item, open) {
				var btn = item.querySelector('.ymct-mobile-acc-toggle');
				var panel = item.querySelector('.ymct-mobile-acc-panel');
				if (!btn || !panel) {
					return;
				}
				item.classList.toggle('is-open', open);
				btn.setAttribute('aria-expanded', String(open));
				panel.hidden = !open;
			};

			var collapseAll = function () {
				accordionItems.forEach(function (item) {
					setAccOpen(item, false);
				});
			};

			accordionItems.forEach(function (item) {
				var btn = item.querySelector('.ymct-mobile-acc-toggle');
				if (!btn) {
					return;
				}
				btn.addEventListener('click', function (e) {
					e.stopPropagation();
					var willOpen = !item.classList.contains('is-open');
					accordionItems.forEach(function (other) {
						setAccOpen(other, other === item && willOpen);
					});
				});
			});

			var setOpen = function (open) {
				document.body.classList.toggle('ymct-drawer-open', open);
				drawer.classList.toggle('is-open', open);
				drawer.setAttribute('aria-hidden', String(!open));
				backdrop.hidden = !open;
				openBtn.setAttribute('aria-expanded', String(open));
				openBtn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
				if (!open) {
					collapseAll();
				}
			};

			openBtn.addEventListener('click', function (e) {
				e.preventDefault();
				e.stopPropagation();
				setOpen(!drawer.classList.contains('is-open'));
			});
			if (closeBtn) {
				closeBtn.addEventListener('click', function (e) {
					e.preventDefault();
					setOpen(false);
				});
			}
			backdrop.addEventListener('click', function () {
				setOpen(false);
			});
			document.addEventListener('keydown', function (e) {
				if (e.key === 'Escape') {
					setOpen(false);
				}
			});
			window.addEventListener('resize', function () {
				if (window.matchMedia('(min-width: 901px)').matches) {
					setOpen(false);
				}
			});
		}
	}

	function boot() {
		document.querySelectorAll('[data-ymct-header]').forEach(initHeader);
	}

	if (document.readyState === 'loading') {
		document.addEventListener('DOMContentLoaded', boot);
	} else {
		boot();
	}
})();
