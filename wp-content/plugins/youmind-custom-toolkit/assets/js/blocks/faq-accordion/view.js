/**
 * FAQ Accordion — open one item at a time (index.html FAQ).
 */
(function () {
	'use strict';

	function setOpen(item, open) {
		var trigger = item.querySelector('[data-faq-trigger]');
		var panel = item.querySelector('[data-faq-panel]');
		if (!trigger || !panel) {
			return;
		}
		item.classList.toggle('is-open', open);
		trigger.setAttribute('aria-expanded', open ? 'true' : 'false');
		if (open) {
			panel.removeAttribute('hidden');
		} else {
			panel.setAttribute('hidden', '');
		}
	}

	function bind(root) {
		root.querySelectorAll('[data-faq-item]').forEach(function (item) {
			var trigger = item.querySelector('[data-faq-trigger]');
			if (!trigger) {
				return;
			}
			trigger.addEventListener('click', function () {
				var willOpen = !item.classList.contains('is-open');
				root.querySelectorAll('[data-faq-item]').forEach(function (other) {
					setOpen(other, willOpen && other === item);
				});
			});
		});
	}

	function init() {
		document.querySelectorAll('[data-faq-root]').forEach(bind);
	}

	if (document.readyState === 'loading') {
		document.addEventListener('DOMContentLoaded', init);
	} else {
		init();
	}
})();
