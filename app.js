import { cash, count, esc, form, goButton, heading, hero, link, pill, Problem, rows } from './ui.js';
import { labelRequest } from './labels.js';

const methods = { mail: 'Mail it back', dropoff: 'Drop it off' };

function seed() {
  return {
    pack: 'standard',
    orders: [
      { id: 'SL-1042', date: 'February 8, 2027', items: [
        { id: 'kettle', name: 'Harbor Kettle', purchased: 2, price: 4800 },
        { id: 'lamp', name: 'Arc Desk Lamp', purchased: 1, price: 6800 },
      ] },
      { id: 'SL-1045', date: 'February 12, 2027', items: [
        { id: 'blanket', name: 'Sunday Throw', purchased: 1, price: 4200 },
      ] },
    ],
    initial: { returns: [], nextId: 201 },
  };
}

function orderFrom(path, fixtures) {
  return fixtures.orders.find(order => path === '/orders/' + order.id);
}

function returnable(state, order, item) {
  return item.purchased - state.returns
    .filter(entry => entry.orderId === order.id && entry.itemId === item.id)
    .reduce((sum, entry) => sum + entry.quantity, 0);
}

function view({ path, state, fixtures, fields }) {
  if (path === '/') return { title: 'Return center', html: hero({
    title: 'Give it a second loop.',
    lead: 'Choose an item from a recent order, pick how to send it back, and get a demo return label.',
    action: link('/orders', 'Find an order', 'button'),
    detail: `<strong>${fixtures.orders.length} orders</strong><small>Available in this workspace</small>`,
  }) + `<section class="section"><h2>How returns work</h2><div class="cards">
    <article class="panel feature"><h3>Choose an item</h3><p>Select an order, quantity, and reason for the return.</p></article>
    <article class="panel feature"><h3>Choose a handoff</h3><p>Mail your item or take it to a drop-off counter.</p></article>
    <article class="panel feature"><h3>Save the label</h3><p>View the label and tracking reference in My returns.</p></article>
  </div></section>` };

  if (path === '/orders') return { title: 'Orders', html: heading('Your orders', 'Choose an order to see which items you can return.') +
    `<div class="stack">${fixtures.orders.map(order => `<article class="panel row"><div><h2>Order ${order.id}</h2>
      <p>${esc(order.date)} · ${order.items.map(item => esc(item.name)).join(', ')}</p></div>${link('/orders/' + order.id, 'Open ' + order.id)}</article>`).join('')}</div>` };

  const order = orderFrom(path, fixtures);
  if (order) return { title: order.id, html: heading('Order ' + order.id, 'Delivered ' + order.date, link('/orders', 'All orders')) +
    `<div class="stack">${order.items.map(item => {
      const available = returnable(state, order, item);
      return `<article class="panel row"><div><h2>${esc(item.name)}</h2><p>${available} eligible to return</p></div>
        ${available ? link(path + '/' + item.id, 'Return ' + item.name) : pill('Already returned')}</article>`;
    }).join('')}</div>` };

  const [, route, orderId, itemId] = path.split('/');
  const parentOrder = route === 'orders' && fixtures.orders.find(entry => entry.id === orderId);
  const item = parentOrder && parentOrder.items.find(entry => entry.id === itemId);
  if (item) {
    const available = returnable(state, parentOrder, item);
    const saved = key => fields?.get(key);
    return { title: 'Return ' + item.name, html: heading('Return ' + item.name, 'Order ' + orderId, link('/orders/' + orderId, 'Back to order')) +
      `<div class="layout"><section class="panel"><h2>Return details</h2>${available ? form('create', path, `
        <input type="hidden" name="order" value="${orderId}"><input type="hidden" name="item" value="${itemId}">
        <label>Quantity<input type="number" name="quantity" min="1" max="${available}" value="${esc(saved('quantity') ?? 1)}" required></label>
        <label>Reason<select name="reason" required><option value="">Select a reason</option>
        ${['Arrived damaged', 'Changed my mind', 'Wrong item'].map(reason => `<option ${saved('reason') === reason ? 'selected' : ''}>${reason}</option>`).join('')}</select></label>
        <label>Return method<select name="method">${Object.entries(methods).map(([id, label]) => `<option value="${id}" ${saved('method') === id ? 'selected' : ''}>${label}</option>`).join('')}</select></label>
        ${goButton('Create return label')}`) : '<p>This item has no remaining eligible units.</p>'}</section>
        <aside class="panel"><h2>Item summary</h2>${rows([['Unit price', cash(item.price)], ['Purchased', item.purchased], ['Eligible to return', available]])}</aside></div>` };
  }

  if (path === '/returns') return { title: 'My returns', html: heading('My returns', 'Find the status and label for each return.', link('/orders', 'Find an order')) +
    (state.returns.length ? `<div class="stack">${state.returns.map(entry => `<article class="panel row"><div><h2>${entry.id} · ${esc(entry.itemName)}</h2>
    <p>${esc(methods[entry.method])} · ${esc(entry.label.tracking)}</p>
    <p class="meta">Qty ${entry.quantity} · ${esc(entry.reason)}</p></div>${link('/returns/' + entry.id, 'Open ' + entry.id)}</article>`).join('')}</div>` : '<p class="empty">No returns yet.</p>') };

  const entry = route === 'returns' && state.returns.find(record => record.id === orderId);
  if (!entry) return;
  if (itemId === 'label') {
    return { title: 'Label ' + entry.id, html: heading('Return label', entry.id + ' · ' + entry.itemName, link('/returns/' + entry.id, 'Back to return')) +
    `<section class="panel shipping-label"><div class="row"><h2>${esc(entry.label.service)}</h2>${pill('Demo label')}</div>
      <div class="barcode" aria-hidden="true"></div>
      ${rows([['Tracking reference', entry.label.tracking], ['Handoff', methods[entry.label.method]], ['Destination', 'Second Loop Returns Center']])}
      <p>${esc(entry.label.instructions)}</p></section>` };
  }
  return { title: entry.id, html: heading('Return ' + entry.id, 'Your return has been created.', link('/returns', 'My returns')) +
    `<div class="layout"><section class="panel"><div class="row"><h2>${esc(entry.itemName)}</h2>${pill('Label ready')}</div>
    ${rows([['Order', entry.orderId], ['Quantity', entry.quantity], ['Reason', entry.reason], ['Selected method', methods[entry.method]], ['Tracking reference', entry.label.tracking]])}
    ${link('/returns/' + entry.id + '/label', 'View return label', 'button')}</section>
    <aside class="panel"><h2>Handoff instructions</h2><p>${esc(entry.label.instructions)}</p></aside></div>` };
}

async function act({ action, state, fixtures, fields }) {
  if (action !== 'create') throw new Problem('This action is unavailable.', 404);
  const order = fixtures.orders.find(entry => entry.id === fields.get('order'));
  const item = order?.items.find(entry => entry.id === fields.get('item'));
  if (!item) throw new Problem('Choose an eligible order item.');
  const quantity = count(fields, 'quantity', 'a quantity', item.purchased);
  if (quantity > returnable(state, order, item)) throw new Problem('That quantity is no longer eligible.');
  const reason = fields.get('reason');
  const method = fields.get('method');
  if (!['Arrived damaged', 'Changed my mind', 'Wrong item'].includes(reason)) throw new Problem('Choose a return reason.');
  if (!Object.hasOwn(methods, method)) throw new Problem('Choose a return method.');
  const id = 'RT-' + state.nextId++;
  const label = await labelRequest('/labels', { id, method });
  state.returns.unshift({ id, orderId: order.id, itemId: item.id, itemName: item.name, quantity, reason, method, label });
  return '/returns/' + id;
}

export const app = {
  slug: 'second-loop-returns', name: 'Second Loop Returns', mark: '↻', port: 3103, fixtureVersion: 1,
  setupHelp: 'Run npm run setup from the repository root.',
  nav: [['/', 'Return center'], ['/orders', 'Orders'], ['/returns', 'My returns']],
  checkStartup: () => labelRequest('/healthz'),
  seed, view, act,
};
