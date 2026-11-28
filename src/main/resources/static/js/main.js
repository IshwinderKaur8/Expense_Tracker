import './expenses.js';
import './budgets.js';
import './report.js';
import './dashboard.js';
import { initAuth } from './auth.js';
import { loadCategories } from './categories.js';
import { emit, errorText, notify, state } from './util.js';
import { initSubscriptions } from './subscriptions.js';

const monthInput = document.querySelector('#month');
monthInput.value = state.month;

monthInput.addEventListener('change', () => {
  if (!monthInput.value) return;                 // the user cleared the field
  state.month = monthInput.value;
  emit('month-changed');
});

async function start() {                         // runs once a login session is confirmed
  try {
    await loadCategories();                      // fills the dropdowns first
    await initSubscriptions();
  } catch (error) {
    notify(errorText(error), true);
  }
  emit('month-changed');                         // first load of the list and report
}


const navItems = document.querySelectorAll('.nav-item[data-view]');
const pageSections = document.querySelectorAll('.page-section');

navItems.forEach((item) => {
  item.addEventListener('click', () => {
    const targetId = item.dataset.view;

    pageSections.forEach((section) => {
      section.hidden = section.id !== targetId;
    });

    navItems.forEach((nav) => nav.classList.toggle('active', nav === item));
  });
});

pageSections.forEach((section) => {
  section.hidden = section.id !== 'dashboard-section';
});
await initAuth(start);
