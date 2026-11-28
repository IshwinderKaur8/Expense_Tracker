
import { api, money, errorText, notify, on, state } from './util.js';

const PALETTE = ['#4e79a7', '#f28e2b', '#e15759', '#76b7b2', '#59a14f',
                 '#edc948', '#b07aa1', '#ff9da7', '#9c755f', '#bab0ac'];

const totalSpent = document.querySelector('#dashboard-total-spent');
const budget = document.querySelector('#dashboard-budget');
const remaining = document.querySelector('#dashboard-remaining');
const utilization = document.querySelector('#dashboard-utilization');

const categoryCanvas = document.querySelector('#dashboard-category-chart');
const dailyCanvas = document.querySelector('#dashboard-daily-chart');

const categoryEmpty = document.querySelector('#dashboard-category-empty');
const dailyEmpty = document.querySelector('#dashboard-daily-empty');

let categoryChart = null;
let dailyChart = null;

async function loadDashboard() {
  const requestedMonth = state.month;

  try {
    const report = await api(`/reports/monthly?month=${requestedMonth}`);

    // Ignore stale responses if the user changes months.
    if (requestedMonth !== state.month) return;

    renderSummary(report);
    renderCharts(report);
  } catch (error) {
    notify(errorText(error), true);
  }
}

function renderSummary(report) {
  totalSpent.textContent = money(report.totalSpent);

  budget.textContent = report.overallBudget == null
    ? 'Not set'
    : money(report.overallBudget);

  remaining.textContent = report.remaining == null
    ? 'Not set'
    : money(report.remaining);

  utilization.textContent = report.overallPercentUsed == null
    ? 'Not set'
    : `${Number(report.overallPercentUsed).toFixed(1)}%`;
}

function renderCharts(report) {
  categoryChart?.destroy();
  dailyChart?.destroy();

  categoryChart = null;
  dailyChart = null;

  const spending = report.byCategory.filter((line) => Number(line.spent) > 0);

  categoryEmpty.hidden = spending.length > 0;
  dailyEmpty.hidden = report.dailyTotals.length > 0;

  if (spending.length > 0) {
    categoryChart = new Chart(categoryCanvas, {
      type: 'doughnut',
      data: {
        labels: spending.map((line) => line.name),
        datasets: [{
          data: spending.map((line) => line.spent),
          backgroundColor: spending.map(
            (line, index) => line.color ?? PALETTE[index % PALETTE.length]
          ),
        }],
      },
      options: {
        maintainAspectRatio: false,
        plugins: {
          legend: { position: 'bottom' },
        },
      },
    });
  }

  if (report.dailyTotals.length > 0) {
    dailyChart = new Chart(dailyCanvas, {
      type: 'bar',
      data: {
        labels: report.dailyTotals.map((day) => Number(day.date.slice(8))),
        datasets: [{
          label: 'Spent per day',
          data: report.dailyTotals.map((day) => day.total),
          backgroundColor: '#4e79a7',
        }],
      },
      options: {
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
        },
        scales: {
          y: { beginAtZero: true },
        },
      },
    });
  }
}

on('month-changed', loadDashboard);
on('data-changed', loadDashboard);
