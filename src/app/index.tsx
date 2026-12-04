import { useCallback, useEffect, useState } from "react";

import {
  Alert,
  FlatList,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

import { useSQLiteContext } from "expo-sqlite";

import {
  Expense,
  addExpense,
  deleteExpense,
  getFilteredExpenses,
  getFilteredTotal,
  updateExpense,
} from "../../db/database";

const CATEGORIES = ["Food", "Transport", "Bills", "Other"];

const FILTER_OPTIONS = ["All", ...CATEGORIES];

export default function ExpenseTrackerScreen() {
  const db = useSQLiteContext();

  // List and summary state
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [total, setTotal] = useState(0);

  // Form state
  const [editingId, setEditingId] = useState<number | null>(null);
  const [title, setTitle] = useState("");
  const [amount, setAmount] = useState("");
  const [category, setCategory] = useState("Food");

  // Filter and search state
  const [selectedFilter, setSelectedFilter] = useState("All");
  const [searchQuery, setSearchQuery] = useState("");

  // Load filtered data from SQLite
  const loadData = useCallback(async () => {
    const data = await getFilteredExpenses(db, selectedFilter, searchQuery);

    const sum = await getFilteredTotal(db, selectedFilter, searchQuery);

    setExpenses(data);
    setTotal(sum);
  }, [db, selectedFilter, searchQuery]);

  // Reload whenever filter or search changes
  useEffect(() => {
    loadData();
  }, [loadData]);

  // Reset form back to Add mode
  const resetForm = () => {
    setEditingId(null);
    setTitle("");
    setAmount("");
    setCategory("Food");
  };

  // Handle Add or Update
  const handleSave = async () => {
    const parsedAmount = parseFloat(amount);

    // Validate input
    if (
      !title.trim() ||
      !amount.trim() ||
      !Number.isFinite(parsedAmount) ||
      parsedAmount <= 0
    ) {
      Alert.alert("Invalid Input", "Please enter a valid title and amount.");

      return;
    }

    // Update existing expense
    if (editingId !== null) {
      await updateExpense(db, editingId, title.trim(), parsedAmount, category);
    } else {
      // Add new expense
      await addExpense(db, title.trim(), parsedAmount, category);
    }

    resetForm();

    await loadData();
  };

  // Populate form when tapping a card to edit
  const handleStartEdit = (item: Expense) => {
    setEditingId(item.id);
    setTitle(item.title);
    setAmount(item.amount.toString());
    setCategory(item.category);
  };

  // Handle Delete
  const handleDelete = async (id: number) => {
    await deleteExpense(db, id);

    if (editingId === id) {
      resetForm();
    }

    await loadData();
  };

  return (
    <View style={styles.container}>
      {/* Total Summary Card */}
      <View style={styles.summaryCard}>
        <Text style={styles.summaryLabel}>
          {selectedFilter === "All" ? "Total Spent" : `${selectedFilter} Total`}
        </Text>

        <Text style={styles.summaryAmount}>Rs. {total.toFixed(2)}</Text>
      </View>

      {/* Add / Edit Form */}
      <View style={styles.form}>
        <Text style={styles.formTitle}>
          {editingId !== null ? "Edit Expense" : "New Expense"}
        </Text>

        <TextInput
          style={styles.input}
          placeholder="Expense title (Lunch)"
          value={title}
          onChangeText={setTitle}
        />

        <TextInput
          style={styles.input}
          placeholder="Amount (450)"
          keyboardType="numeric"
          value={amount}
          onChangeText={setAmount}
        />

        {/* Form Category Selector */}
        <View style={styles.categoryRow}>
          {CATEGORIES.map((cat) => (
            <TouchableOpacity
              key={cat}
              style={[styles.chip, category === cat && styles.chipActive]}
              onPress={() => setCategory(cat)}
            >
              <Text
                style={[
                  styles.chipText,
                  category === cat && styles.chipTextActive,
                ]}
              >
                {cat}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <View style={styles.formButtonRow}>
          <TouchableOpacity
            style={[
              styles.addButton,
              editingId !== null && styles.updateButton,
            ]}
            onPress={handleSave}
          >
            <Text style={styles.addButtonText}>
              {editingId !== null ? "Update Expense" : "+ Add Expense"}
            </Text>
          </TouchableOpacity>

          {editingId !== null && (
            <TouchableOpacity style={styles.cancelButton} onPress={resetForm}>
              <Text style={styles.cancelButtonText}>Cancel</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>

      {/* Search Bar */}
      <TextInput
        style={styles.searchInput}
        placeholder="Search expenses by title..."
        value={searchQuery}
        onChangeText={setSearchQuery}
      />

      {/* Category Filter Bar */}
      <View style={styles.filterContainer}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          {FILTER_OPTIONS.map((filter) => (
            <TouchableOpacity
              key={filter}
              style={[
                styles.filterChip,
                selectedFilter === filter && styles.filterChipActive,
              ]}
              onPress={() => setSelectedFilter(filter)}
            >
              <Text
                style={[
                  styles.filterChipText,
                  selectedFilter === filter && styles.filterChipTextActive,
                ]}
              >
                {filter}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      {/* Expense List */}
      <FlatList
        data={expenses}
        keyExtractor={(item) => item.id.toString()}
        contentContainerStyle={styles.listContent}
        ListEmptyComponent={
          <Text style={styles.emptyText}>No matching expenses found.</Text>
        }
        renderItem={({ item }) => (
          <TouchableOpacity
            style={[styles.card, editingId === item.id && styles.cardEditing]}
            onPress={() => handleStartEdit(item)}
            activeOpacity={0.7}
          >
            <View style={styles.cardLeft}>
              <Text style={styles.cardTitle}>{item.title}</Text>

              <Text style={styles.cardMeta}>
                {item.category} • {item.date}
              </Text>
            </View>

            <View style={styles.cardRight}>
              <Text style={styles.cardAmount}>
                Rs. {item.amount.toFixed(2)}
              </Text>

              <TouchableOpacity onPress={() => handleDelete(item.id)}>
                <Text style={styles.deleteText}>Delete</Text>
              </TouchableOpacity>
            </View>
          </TouchableOpacity>
        )}
      />
    </View>
  );
}

// Stylesheet
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F4F5FA",
    padding: 10,
  },

  summaryCard: {
    backgroundColor: "#1E293B",
    borderRadius: 8,
    padding: 15,
    marginBottom: 12,
  },

  summaryLabel: {
    color: "#AAB5C5",
    fontSize: 12,
    marginBottom: 3,
  },

  summaryAmount: {
    color: "#FFFFFF",
    fontSize: 23,
    fontWeight: "bold",
  },

  form: {
    backgroundColor: "#FFFFFF",
    padding: 10,
    borderRadius: 8,
    marginBottom: 10,
  },

  formTitle: {
    fontSize: 14,
    fontWeight: "bold",
    color: "#263449",
    marginBottom: 8,
  },

  input: {
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#E4E7EC",
    borderRadius: 6,
    paddingHorizontal: 10,
    height: 37,
    fontSize: 12,
    marginBottom: 7,
  },

  categoryRow: {
    flexDirection: "row",
    gap: 6,
    marginVertical: 3,
    flexWrap: "wrap",
  },

  chip: {
    backgroundColor: "#E9EDF2",
    borderRadius: 15,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },

  chipActive: {
    backgroundColor: "#2563EB",
  },

  chipText: {
    color: "#64748B",
    fontSize: 11,
  },

  chipTextActive: {
    color: "#FFFFFF",
    fontWeight: "bold",
  },

  formButtonRow: {
    flexDirection: "row",
    gap: 6,
    marginTop: 6,
  },

  addButton: {
    flex: 1,
    backgroundColor: "#2563EB",
    padding: 10,
    borderRadius: 6,
    alignItems: "center",
  },

  updateButton: {
    backgroundColor: "#059669",
  },

  addButtonText: {
    color: "#FFFFFF",
    fontSize: 12,
    fontWeight: "bold",
  },

  cancelButton: {
    backgroundColor: "#E5E7EB",
    padding: 10,
    borderRadius: 6,
    alignItems: "center",
  },

  cancelButtonText: {
    color: "#374151",
    fontSize: 12,
  },

  searchInput: {
    backgroundColor: "#FFFFFF",
    borderRadius: 7,
    borderWidth: 1,
    borderColor: "#E5E7EB",
    height: 37,
    paddingHorizontal: 10,
    fontSize: 12,
    marginBottom: 8,
  },

  filterContainer: {
    marginBottom: 8,
  },

  filterChip: {
    backgroundColor: "#E9EDF2",
    borderRadius: 15,
    paddingHorizontal: 12,
    paddingVertical: 6,
    marginRight: 6,
  },

  filterChipActive: {
    backgroundColor: "#1E293B",
  },

  filterChipText: {
    color: "#64748B",
    fontSize: 11,
  },

  filterChipTextActive: {
    color: "#FFFFFF",
    fontWeight: "bold",
  },

  listContent: {
    paddingBottom: 15,
  },

  card: {
    backgroundColor: "#FFFFFF",
    borderRadius: 7,
    padding: 12,
    marginBottom: 8,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },

  cardEditing: {
    borderWidth: 1,
    borderColor: "#059669",
    backgroundColor: "#ECFDF5",
  },

  cardLeft: {
    flex: 1,
  },

  cardTitle: {
    color: "#263449",
    fontWeight: "bold",
    fontSize: 13,
  },

  cardMeta: {
    color: "#94A3B8",
    fontSize: 10,
    marginTop: 3,
  },

  cardRight: {
    alignItems: "flex-end",
  },

  cardAmount: {
    color: "#263449",
    fontSize: 12,
    fontWeight: "bold",
  },

  deleteText: {
    color: "#DC5555",
    fontSize: 10,
    marginTop: 5,
  },

  emptyText: {
    color: "#94A3B8",
    textAlign: "center",
    marginTop: 20,
    fontSize: 12,
  },
});
