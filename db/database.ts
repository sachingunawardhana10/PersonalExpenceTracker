import { SQLiteDatabase } from "expo-sqlite";

// Expense data structure
export type Expense = {
  id: number;
  title: string;
  amount: number;
  category: string;
  date: string;
};

// 1. Initialize database and create expenses table
export async function initDatabase(db: SQLiteDatabase) {
  await db.execAsync(`
    PRAGMA journal_mode = WAL;

    CREATE TABLE IF NOT EXISTS expenses (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      amount REAL NOT NULL,
      category TEXT NOT NULL,
      date TEXT NOT NULL
    );
  `);
}

// 2. CREATE: Add a new expense
export async function addExpense(
  db: SQLiteDatabase,
  title: string,
  amount: number,
  category: string,
) {
  const date = new Date().toISOString().split("T")[0];

  const result = await db.runAsync(
    "INSERT INTO expenses (title, amount, category, date) VALUES (?, ?, ?, ?)",
    [title, amount, category, date],
  );

  return result.lastInsertRowId;
}

// 3. READ: Get filtered expenses
export async function getFilteredExpenses(
  db: SQLiteDatabase,
  selectedFilter: string,
  searchQuery: string,
) {
  return await db.getAllAsync<Expense>(
    `SELECT * FROM expenses
     WHERE (? = 'All' OR category = ?)
     AND title LIKE ?
     ORDER BY id DESC`,
    [selectedFilter, selectedFilter, `%${searchQuery}%`],
  );
}

// 4. UPDATE: Edit an existing expense
export async function updateExpense(
  db: SQLiteDatabase,
  id: number,
  title: string,
  amount: number,
  category: string,
) {
  await db.runAsync(
    "UPDATE expenses SET title = ?, amount = ?, category = ? WHERE id = ?",
    [title, amount, category, id],
  );
}

// 5. DELETE: Remove an expense
export async function deleteExpense(db: SQLiteDatabase, id: number) {
  await db.runAsync("DELETE FROM expenses WHERE id = ?", [id]);
}

// 6. Calculate filtered expense total
export async function getFilteredTotal(
  db: SQLiteDatabase,
  selectedFilter: string,
  searchQuery: string,
) {
  const result = await db.getFirstAsync<{ total: number }>(
    `SELECT COALESCE(SUM(amount), 0) AS total
     FROM expenses
     WHERE (? = 'All' OR category = ?)
     AND title LIKE ?`,
    [selectedFilter, selectedFilter, `%${searchQuery}%`],
  );

  return result?.total ?? 0;
}
