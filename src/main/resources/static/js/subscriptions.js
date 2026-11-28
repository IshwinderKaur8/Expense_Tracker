import { api, el, errorText, notify, state, todayLocal, on } from './util.js';

const form = document.querySelector('#subscription-form');
const amountInput = document.querySelector('#subscription-amount');
const categorySelect = document.querySelector('#subscription-category');
const frequencySelect = document.querySelector('#subscription-frequency');
const startDateInput = document.querySelector('#subscription-start-date');
const descriptionInput = document.querySelector('#subscription-description');
const tableBody = document.querySelector('#subscription-table tbody');

let subscriptions = [];

startDateInput.value = todayLocal();

function populateCategories() {
  const previousValue = categorySelect.value;

  categorySelect.replaceChildren(
    ...state.categories.map((category) =>
      el('option', { value: category.id }, category.name)
    )
  );

  if ([...categorySelect.options].some((option) => option.value === previousValue)) {
    categorySelect.value = previousValue;
  }
}

function categoryName(id) {
  return state.categories.find((category) => category.id === id)?.name ?? 'Unknown';
}


function displayedDueDates(subscription) {
  const [year, month] = state.month.split("-").map(Number);
  const monthStart = new Date(year, month - 1, 1);
  const monthEnd = new Date(year, month, 0);
  const start = new Date(subscription.startDate + "T00:00:00");

  if (start > monthEnd) return [];

  const dates = [];
  const frequency = subscription.frequency;

  if (frequency === "MONTHLY") {
    const day = start.getDate();
    const lastDay = monthEnd.getDate();
    dates.push(new Date(year, month - 1, Math.min(day, lastDay)));
  } else if (frequency === "YEARLY") {
    if (start.getMonth() === month - 1) {
      dates.push(new Date(year, month - 1, start.getDate()));
    }
  } else if (frequency === "WEEKLY") {
    const current = new Date(start);
    while (current < monthStart) current.setDate(current.getDate() + 7);
    while (current <= monthEnd) {
      dates.push(new Date(current));
      current.setDate(current.getDate() + 7);
    }
  }

    return dates.map((date) =>
    `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`
  );
}
function render() {
  if (subscriptions.length === 0) {
    tableBody.replaceChildren(
      el('tr', {},
        el('td', { colspan: '7' }, 'No subscriptions yet.')
      )
    );
    return;
  }

  tableBody.replaceChildren(...subscriptions.map((subscription) => {
    const status = subscription.active ? 'Active' : 'Paused';

    const pauseResumeButton = el('button', {
      type: 'button',
      onclick: () => toggleStatus(subscription),
    }, subscription.active ? 'Pause' : 'Resume');

    const deleteButton = el('button', {
      type: 'button',
      class: 'danger',
      onclick: () => remove(subscription),
    }, 'Delete');

    return el('tr', {},
      el('td', {}, subscription.description || 'Subscription'),
      el('td', {}, categoryName(subscription.categoryId)),
      el('td', { class: 'num' }, Number(subscription.amount).toFixed(2)),
      el('td', {}, subscription.frequency),
      el('td', {}, displayedDueDates(subscription).join(', ') || 'No occurrence'),
      el('td', {}, status),
      el('td', {}, pauseResumeButton, deleteButton)
    );
  }));
}

async function loadSubscriptions() {
  try {
    subscriptions = await api('/subscriptions');
    render();
  } catch (error) {
    notify(errorText(error), true);
  }
}

form.addEventListener('submit', async (event) => {
  event.preventDefault();

  try {
    await api('/subscriptions', {
      method: 'POST',
      body: JSON.stringify({
        amount: Number(amountInput.value),
        categoryId: Number(categorySelect.value),
        frequency: frequencySelect.value,
        startDate: startDateInput.value,
        description: descriptionInput.value.trim() || null,
      }),
    });

    form.reset();
    startDateInput.value = todayLocal();
    notify('Subscription added');
    await loadSubscriptions();
  } catch (error) {
    notify(errorText(error), true);
  }
});

async function toggleStatus(subscription) {
  const action = subscription.active ? 'pause' : 'resume';

  try {
    await api(`/subscriptions/${subscription.id}/${action}`, {
      method: 'PATCH',
    });

    notify(`Subscription ${action}d`);
    await loadSubscriptions();
  } catch (error) {
    notify(errorText(error), true);
  }
}

async function remove(subscription) {
  if (!confirm(`Delete "${subscription.description || 'Subscription'}"?`)) return;

  try {
    await api(`/subscriptions/${subscription.id}`, {
      method: 'DELETE',
    });

    notify('Subscription deleted');
    await loadSubscriptions();
  } catch (error) {
    notify(errorText(error), true);
  }
}

export async function initSubscriptions() {
  populateCategories();
  await loadSubscriptions();
}

on('categories-changed', populateCategories);
 on('month-changed', render);






