import { Budget, Category, Goal, Group, GroupExpense, RecurringRule, Transaction, User } from '../models/index.js';
import bcrypt from 'bcryptjs';
import { createDefaultCategories } from '../services/categoryService.js';
import { createRule } from '../services/recurringService.js';
import { daysInMonth, startOfToday } from '../utils/dates.js';
import { splitByPercent, splitEqually } from '../utils/split.js';
import { DEMO_USERS } from './demoUsers.js';

/**
 * A small random generator with a fixed start ("seed"), so the demo data is the
 * same every time. Math.random() would give different data on each start.
 */
function createRandom(seed) {
  let state = seed;
  return () => {
    state = (state * 1664525 + 1013904223) % 4294967296;
    return state / 4294967296;
  };
}

function utcDay(year, monthIndex, day) {
  return new Date(Date.UTC(year, monthIndex, day));
}

// Day-by-day spending habits. Each one may happen on a given day.
const HABITS = [
  { title: 'Coffee', category: 'Food', chance: 0.55, min: 350, max: 650, weekdaysOnly: true, tags: ['coffee'] },
  { title: 'Lunch', category: 'Food', chance: 0.3, min: 900, max: 1600, weekdaysOnly: true, tags: ['work'] },
  { title: 'Groceries', category: 'Food', chance: 0.22, min: 3200, max: 9800, tags: [] },
  { title: 'Uber', category: 'Transport', chance: 0.12, min: 700, max: 2400, tags: [] },
  { title: 'Gas', category: 'Transport', chance: 0.05, min: 3500, max: 5200, tags: ['car'] },
  { title: 'Cinema', category: 'Fun', chance: 0.06, min: 1100, max: 2600, weekendOnly: true, tags: ['weekend'] },
  { title: 'Drinks with friends', category: 'Fun', chance: 0.1, min: 1800, max: 5200, weekendOnly: true, tags: ['weekend'] },
  { title: 'Pharmacy', category: 'Health', chance: 0.04, min: 600, max: 3400, tags: [] },
  { title: 'Amazon order', category: 'Shopping', chance: 0.07, min: 1500, max: 8900, tags: ['online'] },
  { title: 'Clothes', category: 'Shopping', chance: 0.025, min: 2500, max: 12000, tags: [] },
  { title: 'Pizza night', category: 'Food', chance: 0.07, min: 1800, max: 3200, weekendOnly: true, tags: ['weekend'] },
];

const RECURRING = [
  { title: 'Salary', type: 'income', category: 'Salary', amountCents: 320000, day: 1 },
  { title: 'Rent', type: 'expense', category: 'Home', amountCents: 95000, day: 2 },
  { title: 'Bus pass', type: 'expense', category: 'Transport', amountCents: 4500, day: 1 },
  { title: 'Netflix', type: 'expense', category: 'Subscriptions', amountCents: 1549, day: 3 },
  { title: 'Gym', type: 'expense', category: 'Health', amountCents: 3500, day: 5 },
  { title: 'Spotify', type: 'expense', category: 'Subscriptions', amountCents: 1099, day: 12 },
  { title: 'Internet', type: 'expense', category: 'Home', amountCents: 3999, day: 15 },
  { title: 'Phone plan', type: 'expense', category: 'Subscriptions', amountCents: 2500, day: 28 },
];

const BUDGETS = [
  { category: 'Food', limitCents: 52000 },
  { category: 'Transport', limitCents: 16000 },
  { category: 'Fun', limitCents: 15000, alertPercent: 75 },
  { category: 'Shopping', limitCents: 18000 },
  { category: 'Home', limitCents: 102000, alertPercent: 95 },
  { category: 'Subscriptions', limitCents: 6000 },
];

// Like register(), but with a fixed id (see demoUsers.js).
async function createDemoUser({ id, name, email, password }) {
  const user = await User.create({ _id: id, name, email, passwordHash: await bcrypt.hash(password, 10) });
  await createDefaultCategories(user._id);
  return user;
}

async function seedMainUser(demo, now) {
  const user = await createDemoUser(demo);
  const categories = await Category.find({ user: user._id });
  const categoryId = (categoryName) => categories.find((c) => c.name === categoryName)._id;
  const random = createRandom(42);
  const between = (min, max) => Math.round(min + random() * (max - min));

  const today = startOfToday(now);
  const firstMonth = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth() - 5, 1));

  // 1. Recurring rules that started 5 months ago: creating them fills the history.
  for (const rule of RECURRING) {
    const lastDay = daysInMonth(firstMonth.getUTCFullYear(), firstMonth.getUTCMonth());
    await createRule(user._id, {
      title: rule.title,
      type: rule.type,
      amountCents: rule.amountCents,
      category: String(categoryId(rule.category)),
      frequency: 'monthly',
      interval: 1,
      startDate: utcDay(firstMonth.getUTCFullYear(), firstMonth.getUTCMonth(), Math.min(rule.day, lastDay)),
    });
  }
  // One yearly payment that is coming soon.
  await createRule(user._id, {
    title: 'Cloud storage (yearly)',
    type: 'expense',
    amountCents: 9999,
    category: String(categoryId('Subscriptions')),
    frequency: 'yearly',
    interval: 1,
    startDate: new Date(today.getTime() + 6 * 24 * 60 * 60 * 1000),
  });

  // 2. Daily habits, from 6 months ago until today.
  const transactions = [];
  for (let day = new Date(firstMonth); day <= today; day = new Date(day.getTime() + 86400000)) {
    const weekday = day.getUTCDay();
    const isWeekend = weekday === 0 || weekday === 6;
    const isThisMonth = day.getUTCMonth() === today.getUTCMonth() && day.getUTCFullYear() === today.getUTCFullYear();

    for (const habit of HABITS) {
      if (habit.weekdaysOnly && isWeekend) continue;
      if (habit.weekendOnly && !isWeekend) continue;
      // This month the user eats out a lot more: the dashboard shows a "spike" insight.
      const boost = isThisMonth && habit.category === 'Food' ? 1.6 : 1;
      if (random() > habit.chance * boost) continue;
      transactions.push({
        user: user._id,
        type: 'expense',
        title: habit.title,
        amountCents: between(habit.min, habit.max),
        category: categoryId(habit.category),
        date: new Date(day),
        tags: habit.tags,
      });
    }

    // Freelance work, about twice a month.
    if (random() < 0.06) {
      transactions.push({
        user: user._id,
        type: 'income',
        title: random() < 0.5 ? 'Website for a client' : 'Logo design',
        amountCents: between(25000, 90000),
        category: categoryId('Freelance'),
        date: new Date(day),
        tags: ['freelance'],
        note: 'Paid by bank transfer',
      });
    }
  }
  transactions.push(
    {
      user: user._id,
      type: 'expense',
      title: 'Dentist',
      amountCents: 12000,
      category: categoryId('Health'),
      date: new Date(firstMonth.getTime() + 40 * 86400000),
      note: 'Cleaning + check-up',
    },
    {
      user: user._id,
      type: 'income',
      title: 'Birthday money from grandma',
      amountCents: 10000,
      category: categoryId('Gifts'),
      date: new Date(firstMonth.getTime() + 75 * 86400000),
      tags: ['family'],
    },
  );
  await Transaction.insertMany(transactions);

  // 3. Budgets.
  await Budget.insertMany(
    BUDGETS.map((b) => ({ user: user._id, category: categoryId(b.category), limitCents: b.limitCents, alertPercent: b.alertPercent ?? 80 })),
  );

  // 4. Goals with monthly contributions.
  const monthsAhead = (count) => new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth() + count, 1));
  const monthlyContributions = (amountCents, count) =>
    Array.from({ length: count }, (_, i) => ({
      amountCents,
      date: utcDay(firstMonth.getUTCFullYear(), firstMonth.getUTCMonth() + i, 3),
      note: 'Monthly saving',
    }));

  const emergency = new Goal({
    user: user._id,
    name: 'Emergency fund',
    icon: '🛟',
    targetCents: 600000,
    deadline: monthsAhead(10),
    contributions: monthlyContributions(30000, 6),
  });
  const laptop = new Goal({
    user: user._id,
    name: 'New laptop',
    icon: '💻',
    targetCents: 180000,
    deadline: monthsAhead(3),
    contributions: [...monthlyContributions(15000, 5), { amountCents: -10000, date: today, note: 'Needed it for rent' }],
  });
  const trip = new Goal({
    user: user._id,
    name: 'Trip to Japan',
    icon: '✈️',
    targetCents: 350000,
    contributions: [{ amountCents: 20000, date: today, note: 'First step' }],
  });
  // The goals were "created" 6 months ago (for the on-track calculation).
  for (const goal of [emergency, laptop, trip]) {
    goal.createdAt = firstMonth;
    goal.updatedAt = today;
  }
  await Goal.insertMany([emergency, laptop, trip], { timestamps: false });

  // 5. Shared expense groups.
  await seedTripGroup(user._id, today);
  await seedFlatGroup(user._id, today);

  return transactions.length;
}

async function seedTripGroup(ownerId, today) {
  const group = await Group.create({
    owner: ownerId,
    name: 'Trip to Cusco',
    icon: '🏔️',
    currency: 'USD',
    members: [{ name: 'You', isOwner: true }, { name: 'Ana' }, { name: 'Luis' }, { name: 'Sofía' }],
  });
  const [you, ana, luis, sofia] = group.members.map((m) => m._id);
  const all = [you, ana, luis, sofia];
  const daysAgo = (n) => new Date(today.getTime() - n * 86400000);

  await GroupExpense.insertMany([
    { group: group._id, title: 'Hotel (3 nights)', amountCents: 48000, paidBy: you, splitType: 'equal', shares: splitEqually(48000, all), date: daysAgo(20) },
    { group: group._id, title: 'Dinner at Cicciolina', amountCents: 10000, paidBy: ana, splitType: 'equal', shares: splitEqually(10000, all), date: daysAgo(19) },
    {
      group: group._id,
      title: 'Train to Machu Picchu',
      amountCents: 32000,
      paidBy: luis,
      splitType: 'exact',
      shares: [
        { member: you, amountCents: 9000 },
        { member: ana, amountCents: 9000 },
        { member: luis, amountCents: 7000 },
        { member: sofia, amountCents: 7000 },
      ],
      date: daysAgo(18),
    },
    {
      group: group._id,
      title: 'Rainbow Mountain tour',
      amountCents: 20000,
      paidBy: sofia,
      splitType: 'percent',
      shares: splitByPercent(20000, [
        { member: you, percent: 30 },
        { member: ana, percent: 30 },
        { member: luis, percent: 20 },
        { member: sofia, percent: 20 },
      ]),
      date: daysAgo(17),
    },
    { group: group._id, title: 'Taxi from airport', amountCents: 2500, paidBy: you, splitType: 'equal', shares: splitEqually(2500, [you, ana, luis]), date: daysAgo(21) },
    { group: group._id, title: 'Sofía paid You', amountCents: 5000, paidBy: sofia, splitType: 'exact', shares: [{ member: you, amountCents: 5000 }], date: daysAgo(10), isSettlement: true },
  ]);
}

async function seedFlatGroup(ownerId, today) {
  const group = await Group.create({
    owner: ownerId,
    name: 'Flat 4B',
    icon: '🏠',
    currency: 'USD',
    members: [{ name: 'You', isOwner: true }, { name: 'Marco' }],
  });
  const [you, marco] = group.members.map((m) => m._id);
  const daysAgo = (n) => new Date(today.getTime() - n * 86400000);

  await GroupExpense.insertMany([
    { group: group._id, title: 'Cleaning supplies', amountCents: 2350, paidBy: marco, splitType: 'equal', shares: splitEqually(2350, [you, marco]), date: daysAgo(12) },
    { group: group._id, title: 'Electricity', amountCents: 8740, paidBy: you, splitType: 'equal', shares: splitEqually(8740, [you, marco]), date: daysAgo(8) },
    { group: group._id, title: 'Water', amountCents: 3125, paidBy: marco, splitType: 'equal', shares: splitEqually(3125, [you, marco]), date: daysAgo(3) },
  ]);
}

// A second user with a little data. Useful to check that users never see each other's data.
async function seedSecondUser(demo, now) {
  const user = await createDemoUser(demo);
  const categories = await Category.find({ user: user._id });
  const id = (n) => categories.find((c) => c.name === n)._id;
  const today = startOfToday(now);
  await Transaction.insertMany([
    { user: user._id, type: 'income', title: 'Salary', amountCents: 280000, category: id('Salary'), date: today },
    { user: user._id, type: 'expense', title: 'Maria private expense', amountCents: 77700, category: id('Shopping'), date: today, note: 'Only Maria should see this' },
  ]);
}

/**
 * Deletes everything and creates the demo data. Returns a short summary text.
 */
export async function seedDemoData({ now = new Date() } = {}) {
  await Promise.all(
    [User, Category, Transaction, Budget, RecurringRule, Goal, Group, GroupExpense].map((model) => model.deleteMany({})),
  );

  const [main, second] = DEMO_USERS;
  const count = await seedMainUser(main, now);
  await seedSecondUser(second, now);

  const total = await Transaction.countDocuments();
  return `${DEMO_USERS.length} users, ${total} transactions (${count} from habits). Log in as ${main.email}`;
}
