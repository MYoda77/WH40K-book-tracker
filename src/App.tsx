import React, { useState, useEffect, useRef, useMemo } from "react";
import {
  Search,
  Plus,
  Grid,
  Network,
  Book as BookIcon,
  Users,
  CheckCircle,
  Clock,
  BookOpen,
  LogOut,
  LogIn,
  UserPlus,
  Star,
  Moon,
  Sun,
  Download,
  Upload,
  BarChart3,
  TrendingUp,
  Calendar,
  List,
  Lightbulb,
  Bot,
  Sparkles,
  Trophy,
  Target,
  Zap,
  Flame,
  Award,
  BookMarked,
} from "lucide-react";
import {
  supabase,
  Book,
  Character,
  ReadingList,
  Quote,
  Bookmark,
} from "../supabaseClient";
import "./App.css";

type ViewMode = "grid" | "network" | "stats";
type FilterStatus = "all" | "unread" | "reading" | "completed";
type NetworkFilter = "all" | "series" | "characters" | "timeline";

interface User {
  id: string;
  email: string;
}

interface ReadingGoal {
  id: string;
  user_id: string;
  year: number;
  target_books: number;
  created_at: string;
  updated_at: string;
}

interface BookSeries {
  id: string;
  user_id: string;
  name: string;
  description?: string;
  total_books?: number;
  created_at: string;
  updated_at: string;
}

interface UserGamification {
  user_id: string;
  xp: number;
  level: number;
  streak_days: number;
  last_activity_date?: string;
  total_books_completed: number;
  total_pages_read: number;
  created_at: string;
  updated_at: string;
}

interface Achievement {
  id: string;
  name: string;
  description: string;
  icon: string;
  requirement_type: string;
  requirement_value: number;
  xp_reward: number;
  created_at: string;
}

interface UserAchievement {
  user_id: string;
  achievement_id: string;
  unlocked_at: string;
}

const WH40KBookTracker: React.FC = () => {
  const [user, setUser] = useState<User | null>(null);
  const [books, setBooks] = useState<Book[]>([]);
  const [viewMode, setViewMode] = useState<ViewMode>("grid");
  const [filterStatus, setFilterStatus] = useState<FilterStatus>("all");
  const [currentCategory, setCurrentCategory] = useState<string>("all");
  const [searchTerm, setSearchTerm] = useState<string>("");
  const [showModal, setShowModal] = useState<boolean>(false);
  const [showEditModal, setShowEditModal] = useState<boolean>(false);
  const [editingBook, setEditingBook] = useState<Book | null>(null);
  const [showAuthModal, setShowAuthModal] = useState<boolean>(false);
  const [authMode, setAuthMode] = useState<"signin" | "signup">("signin");
  const [networkFilter, setNetworkFilter] = useState<NetworkFilter>("all");
  const [loading, setLoading] = useState<boolean>(true);
  const [theme, setTheme] = useState<"dark" | "light">(() => {
    const saved = localStorage.getItem("wh40k-theme");
    return (saved as "dark" | "light") || "dark";
  });
  const [sortBy, setSortBy] = useState<string>("dateAdded");
  const [readingGoal, setReadingGoal] = useState<ReadingGoal | null>(null);
  const [showGoalModal, setShowGoalModal] = useState<boolean>(false);
  const [characters, setCharacters] = useState<Character[]>([]);
  const [showCharacterModal, setShowCharacterModal] = useState<boolean>(false);
  const [editingCharacter, setEditingCharacter] = useState<Character | null>(
    null
  );
  const [showCharactersView, setShowCharactersView] = useState<boolean>(false);
  const [showNetworkView, setShowNetworkView] = useState<boolean>(false);
  const [showRecommendations, setShowRecommendations] =
    useState<boolean>(false);
  const [showCalendar, setShowCalendar] = useState<boolean>(false);
  const [showSearchModal, setShowSearchModal] = useState<boolean>(false);
  const [deleteConfirmCharacter, setDeleteConfirmCharacter] = useState<
    string | null
  >(null);
  const [readingLists, setReadingLists] = useState<ReadingList[]>([]);
  const [showListsView, setShowListsView] = useState<boolean>(false);
  const [showListModal, setShowListModal] = useState<boolean>(false);
  const [editingList, setEditingList] = useState<ReadingList | null>(null);
  const [selectedList, setSelectedList] = useState<ReadingList | null>(null);
  const [quotes, setQuotes] = useState<Quote[]>([]);
  const [showQuotesModal, setShowQuotesModal] = useState<boolean>(false);
  const [selectedBookForQuotes, setSelectedBookForQuotes] =
    useState<Book | null>(null);
  const [bookmarks, setBookmarks] = useState<Bookmark[]>([]);
  const [showBookmarksModal, setShowBookmarksModal] = useState<boolean>(false);
  const [selectedBookForBookmarks, setSelectedBookForBookmarks] =
    useState<Book | null>(null);
  const [showAIAssistant, setShowAIAssistant] = useState<boolean>(false);
  const [showAnalytics, setShowAnalytics] = useState<boolean>(false);
  const [series, setSeries] = useState<BookSeries[]>([]);
  const [showSeriesView, setShowSeriesView] = useState<boolean>(false);
  const [showSeriesModal, setShowSeriesModal] = useState<boolean>(false);
  const [editingSeries, setEditingSeries] = useState<BookSeries | null>(null);
  const [userGamification, setUserGamification] =
    useState<UserGamification | null>(null);
  const [achievements, setAchievements] = useState<Achievement[]>([]);
  const [userAchievements, setUserAchievements] = useState<UserAchievement[]>(
    []
  );
  const [showAchievementsModal, setShowAchievementsModal] =
    useState<boolean>(false);
  const [showGamificationPanel, setShowGamificationPanel] =
    useState<boolean>(false);

  const canvasRef = useRef<HTMLCanvasElement>(null);

  // Apply theme to document
  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    localStorage.setItem("wh40k-theme", theme);
  }, [theme]);

  // Check authentication status
  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(
        session?.user
          ? { id: session.user.id, email: session.user.email || "" }
          : null
      );
      setLoading(false);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(
        session?.user
          ? { id: session.user.id, email: session.user.email || "" }
          : null
      );
    });

    return () => subscription.unsubscribe();
  }, []);

  // Fetch books when user logs in
  useEffect(() => {
    if (user) {
      fetchBooks();
      fetchReadingGoal();
      fetchCharacters();
      fetchReadingLists();
      fetchQuotes();
      fetchBookmarks();
      fetchSeries();
      fetchGamificationData();

      // Set up real-time subscription
      const channel = supabase
        .channel("books-changes")
        .on(
          "postgres_changes",
          {
            event: "*",
            schema: "public",
            table: "books",
            filter: `user_id=eq.${user.id}`,
          },
          () => {
            fetchBooks();
          }
        )
        .subscribe();

      return () => {
        supabase.removeChannel(channel);
      };
    }
  }, [user]);

  const fetchBooks = async () => {
    if (!user) return;

    const { data, error } = await supabase
      .from("books")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) {
      console.error("Error fetching books:", error);
    } else {
      setBooks(data || []);
    }
  };

  const fetchReadingGoal = async () => {
    if (!user) return;

    const currentYear = new Date().getFullYear();
    const { data, error } = await supabase
      .from("reading_goals")
      .select("*")
      .eq("year", currentYear)
      .single();

    if (error && error.code !== "PGRST116") {
      console.error("Error fetching reading goal:", error);
    } else {
      setReadingGoal(data || null);
    }
  };

  const fetchCharacters = async () => {
    if (!user) return;

    const { data, error } = await supabase
      .from("characters")
      .select("*")
      .order("name", { ascending: true });

    if (error) {
      console.error("Error fetching characters:", error);
    } else {
      setCharacters(data || []);
    }
  };

  const fetchReadingLists = async () => {
    if (!user) return;

    const { data, error } = await supabase
      .from("reading_lists")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) {
      console.error("Error fetching reading lists:", error);
    } else {
      setReadingLists(data || []);
    }
  };

  const fetchSeries = async () => {
    if (!user) return;

    const { data, error } = await supabase
      .from("book_series")
      .select("*")
      .order("name");

    if (error) {
      console.error("Error fetching series:", error);
    } else {
      setSeries(data || []);
    }
  };

  const fetchGamificationData = async () => {
    if (!user) return;

    // Fetch or create user gamification record
    const { data: gamData, error: gamError } = await supabase
      .from("user_gamification")
      .select("*")
      .eq("user_id", user.id)
      .single();

    if (gamError && gamError.code === "PGRST116") {
      // Create initial gamification record
      const { data: newGam, error: createError } = await supabase
        .from("user_gamification")
        .insert({
          user_id: user.id,
          xp: 0,
          level: 1,
          streak_days: 0,
          total_books_completed: 0,
          total_pages_read: 0,
        })
        .select()
        .single();

      if (!createError && newGam) {
        setUserGamification(newGam);
      }
    } else if (!gamError && gamData) {
      setUserGamification(gamData);
    }

    // Fetch achievements
    const { data: achData, error: achError } = await supabase
      .from("achievements")
      .select("*")
      .order("requirement_value");

    if (!achError) {
      setAchievements(achData || []);
    }

    // Fetch user achievements
    const { data: userAchData, error: userAchError } = await supabase
      .from("user_achievements")
      .select("*")
      .eq("user_id", user.id);

    if (!userAchError) {
      setUserAchievements(userAchData || []);
    }
  };

  const filteredBooks = useMemo(() => {
    return books.filter((book) => {
      const matchesStatus =
        filterStatus === "all" || book.status === filterStatus;
      const matchesCategory =
        currentCategory === "all" || book.category === currentCategory;
      const matchesSearch =
        !searchTerm ||
        book.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
        book.author.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (book.series &&
          book.series.toLowerCase().includes(searchTerm.toLowerCase())) ||
        (book.category &&
          book.category.toLowerCase().includes(searchTerm.toLowerCase()));

      return matchesStatus && matchesCategory && matchesSearch;
    });
  }, [books, filterStatus, currentCategory, searchTerm]);

  const sortedBooks = useMemo(() => {
    const sorted = [...filteredBooks];

    switch (sortBy) {
      case "titleAZ":
        return sorted.sort((a, b) => a.title.localeCompare(b.title));
      case "titleZA":
        return sorted.sort((a, b) => b.title.localeCompare(a.title));
      case "author":
        return sorted.sort((a, b) => a.author.localeCompare(b.author));
      case "rating":
        return sorted.sort((a, b) => (b.rating || 0) - (a.rating || 0));
      case "dateAdded":
        return sorted.sort(
          (a, b) =>
            new Date(b.created_at || "").getTime() -
            new Date(a.created_at || "").getTime()
        );
      case "dateCompleted":
        return sorted.sort((a, b) => {
          if (!a.date_completed) return 1;
          if (!b.date_completed) return -1;
          return (
            new Date(b.date_completed).getTime() -
            new Date(a.date_completed).getTime()
          );
        });
      default:
        return sorted;
    }
  }, [filteredBooks, sortBy]);

  const stats = useMemo(() => {
    const ratedBooks = books.filter((b) => b.rating !== null && b.rating > 0);
    const avgRating =
      ratedBooks.length > 0
        ? ratedBooks.reduce((sum, b) => sum + (b.rating || 0), 0) /
          ratedBooks.length
        : 0;

    return {
      total: books.length,
      completed: books.filter((b) => b.status === "completed").length,
      reading: books.filter((b) => b.status === "reading").length,
      unread: books.filter((b) => b.status === "unread").length,
      averageRating: avgRating,
    };
  }, [books]);

  const categories = useMemo(() => {
    const cats = [...new Set(books.map((b) => b.category).filter(Boolean))];
    return cats.map((cat) => ({
      name: cat as string,
      count: books.filter((b) => b.category === cat).length,
    }));
  }, [books]);

  useEffect(() => {
    if (viewMode === "network" && canvasRef.current && books.length > 0) {
      drawNetwork();
    }
  }, [viewMode, books, networkFilter]);

  const drawNetwork = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    canvas.width = canvas.offsetWidth;
    canvas.height = 600;

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    const nodes: any[] = [];
    const edges: any[] = [];
    const centerX = canvas.width / 2;
    const centerY = canvas.height / 2;

    if (networkFilter === "all" || networkFilter === "series") {
      const seriesMap = new Map<string, Book[]>();
      books.forEach((book) => {
        if (book.series) {
          if (!seriesMap.has(book.series)) {
            seriesMap.set(book.series, []);
          }
          seriesMap.get(book.series)!.push(book);
        }
      });

      let seriesIndex = 0;
      seriesMap.forEach((booksInSeries, seriesName) => {
        const angle = (seriesIndex / seriesMap.size) * Math.PI * 2;
        const radius = 180;
        const seriesX = centerX + Math.cos(angle) * radius;
        const seriesY = centerY + Math.sin(angle) * radius;

        nodes.push({
          id: `series-${seriesName}`,
          label: seriesName,
          x: seriesX,
          y: seriesY,
          radius: 25,
          color: "#ffd700",
          type: "series",
        });

        booksInSeries.forEach((book, bookIndex) => {
          const bookAngle =
            angle + (bookIndex / booksInSeries.length) * 0.5 - 0.25;
          const bookRadius = 250;
          nodes.push({
            id: book.id,
            label:
              book.title.length > 15
                ? book.title.substring(0, 15) + "..."
                : book.title,
            x: centerX + Math.cos(bookAngle) * bookRadius,
            y: centerY + Math.sin(bookAngle) * bookRadius,
            radius: 15,
            color:
              book.status === "completed"
                ? "#00ff00"
                : book.status === "reading"
                ? "#ffa500"
                : "#ff4444",
            type: "book",
          });

          edges.push({
            from: book.id,
            to: `series-${seriesName}`,
            label: book.series_number ? `#${book.series_number}` : "",
          });
        });

        seriesIndex++;
      });
    }

    ctx.strokeStyle = "rgba(255, 215, 0, 0.3)";
    ctx.lineWidth = 1;
    edges.forEach((edge) => {
      const fromNode = nodes.find((n) => n.id === edge.from);
      const toNode = nodes.find((n) => n.id === edge.to);
      if (fromNode && toNode) {
        ctx.beginPath();
        ctx.moveTo(fromNode.x, fromNode.y);
        ctx.lineTo(toNode.x, toNode.y);
        ctx.stroke();
      }
    });

    nodes.forEach((node) => {
      ctx.beginPath();
      ctx.arc(node.x, node.y, node.radius, 0, Math.PI * 2);
      ctx.fillStyle = node.color;
      ctx.fill();
      ctx.strokeStyle = "rgba(255, 255, 255, 0.5)";
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.fillStyle = "white";
      ctx.font = node.type === "series" ? "bold 12px Arial" : "10px Arial";
      ctx.textAlign = "center";
      ctx.fillText(node.label, node.x, node.y + node.radius + 15);
    });
  };

  const addBook = async (
    newBook: Omit<Book, "id" | "user_id" | "created_at" | "updated_at">
  ) => {
    if (!user) return;

    // Check if the series name matches an existing BookSeries
    let seriesId = newBook.series_id;
    console.log("📚 Adding book:", newBook.title, "Series:", newBook.series);
    console.log(
      "📋 Available series:",
      series.map((s) => s.name)
    );

    if (newBook.series && !seriesId) {
      const matchingSeries = series.find(
        (s) => s.name.toLowerCase() === newBook.series?.toLowerCase()
      );
      console.log(
        "🔍 Matching series found:",
        matchingSeries?.name,
        "ID:",
        matchingSeries?.id
      );
      if (matchingSeries) {
        seriesId = matchingSeries.id;
      }
    }

    console.log("💾 Inserting book with series_id:", seriesId);

    if (seriesId) {
      alert(`🔗 Linking "${newBook.title}" to series ID: ${seriesId}`);
    } else {
      alert(`📖 Adding "${newBook.title}" without series link`);
    }

    const { error } = await supabase
      .from("books")
      .insert([{ ...newBook, user_id: user.id, series_id: seriesId }]);

    if (error) {
      console.error("Error adding book:", error);
      alert("Failed to add book. Please try again.");
    } else {
      console.log("✅ Book added successfully!");
      // Refresh books to get the new book with series_id
      await fetchBooks();
    }
  };

  const updateBookStatus = async (id: string, currentStatus: string) => {
    const statuses: Array<"unread" | "reading" | "completed"> = [
      "unread",
      "reading",
      "completed",
    ];
    const currentIndex = statuses.indexOf(currentStatus as any);
    const newStatus = statuses[(currentIndex + 1) % statuses.length];

    const updates: any = { status: newStatus };

    if (newStatus === "reading" && currentStatus === "unread") {
      updates.date_started = new Date().toISOString();
    } else if (newStatus === "completed" && currentStatus === "reading") {
      updates.date_completed = new Date().toISOString();
    }

    const { error } = await supabase.from("books").update(updates).eq("id", id);

    if (error) {
      console.error("Error updating book:", error);
      alert("Failed to update book status.");
    } else {
      // Update gamification when book is completed
      if (newStatus === "completed" && user && userGamification) {
        const book = books.find((b) => b.id === id);
        const xpGained = 100 + (book?.total_pages || 0) * 0.1; // 100 base XP + 0.1 per page
        const newXp = userGamification.xp + xpGained;
        const newLevel = Math.floor(newXp / 1000) + 1; // Level up every 1000 XP

        await supabase
          .from("user_gamification")
          .update({
            xp: newXp,
            level: newLevel,
            total_books_completed: userGamification.total_books_completed + 1,
            total_pages_read:
              userGamification.total_pages_read + (book?.total_pages || 0),
            last_activity_date: new Date().toISOString().split("T")[0],
          })
          .eq("user_id", user.id);

        // Check for achievements
        await checkAchievements(newXp);
        await fetchGamificationData();
      }
    }
  };

  const updateBookRating = async (id: string, rating: number) => {
    const { error } = await supabase
      .from("books")
      .update({ rating })
      .eq("id", id);

    if (error) {
      console.error("Error updating rating:", error);
      alert("Failed to update rating.");
    }
  };

  const updatePagesRead = async (id: string, pages: number) => {
    const { error } = await supabase
      .from("books")
      .update({ pages_read: pages })
      .eq("id", id);

    if (error) {
      console.error("Error updating pages:", error);
      alert("Failed to update pages.");
    }
  };

  const exportCollection = () => {
    const dataStr = JSON.stringify(books, null, 2);
    const dataBlob = new Blob([dataStr], { type: "application/json" });
    const url = URL.createObjectURL(dataBlob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `wh40k-books-${
      new Date().toISOString().split("T")[0]
    }.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const importCollection = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (e) => {
      try {
        const importedBooks = JSON.parse(e.target?.result as string) as Book[];

        // Filter out duplicates based on title and author
        const existingTitles = new Set(
          books.map((b) => `${b.title}|${b.author}`)
        );
        const newBooks = importedBooks.filter(
          (book) => !existingTitles.has(`${book.title}|${book.author}`)
        );

        if (newBooks.length === 0) {
          alert(
            "No new books to import. All books already exist in your collection."
          );
          return;
        }

        // Insert new books into database
        const { error } = await supabase.from("books").insert(
          newBooks.map((book) => ({
            ...book,
            user_id: user?.id,
            created_at: new Date().toISOString(),
          }))
        );

        if (error) {
          console.error("Error importing books:", error);
          alert("Failed to import some books. Please try again.");
        } else {
          alert(
            `Successfully imported ${newBooks.length} new book${
              newBooks.length > 1 ? "s" : ""
            }!`
          );
          // Reset file input
          if (event.target) {
            event.target.value = "";
          }
        }
      } catch (error) {
        console.error("Error parsing JSON:", error);
        alert("Invalid JSON file format. Please export from this app first.");
      }
    };
    reader.readAsText(file);
  };

  const editBook = async (id: string, updatedData: any) => {
    const { error } = await supabase
      .from("books")
      .update(updatedData)
      .eq("id", id);

    if (error) {
      console.error("Error updating book:", error);
      alert("Failed to update book.");
    } else {
      setBooks((prev) =>
        prev.map((book) =>
          book.id === id ? { ...book, ...updatedData } : book
        )
      );
      setShowEditModal(false);
      setEditingBook(null);
    }
  };

  const saveReadingGoal = async (targetBooks: number) => {
    if (!user) return;

    const currentYear = new Date().getFullYear();

    if (readingGoal) {
      // Update existing goal
      const { error } = await supabase
        .from("reading_goals")
        .update({ target_books: targetBooks })
        .eq("id", readingGoal.id);

      if (error) {
        console.error("Error updating reading goal:", error);
        alert("Failed to update reading goal.");
      } else {
        setReadingGoal({ ...readingGoal, target_books: targetBooks });
        setShowGoalModal(false);
      }
    } else {
      // Create new goal
      const { data, error } = await supabase
        .from("reading_goals")
        .insert({
          user_id: user.id,
          year: currentYear,
          target_books: targetBooks,
        })
        .select()
        .single();

      if (error) {
        console.error("Error creating reading goal:", error);
        alert("Failed to create reading goal.");
      } else {
        setReadingGoal(data);
        setShowGoalModal(false);
      }
    }
  };

  const saveCharacter = async (characterData: Partial<Character>) => {
    console.log("saveCharacter called", { characterData, user });
    if (!user) return;

    if (editingCharacter) {
      // Update existing character
      const { error } = await supabase
        .from("characters")
        .update(characterData)
        .eq("id", editingCharacter.id);

      if (error) {
        console.error("Error updating character:", error);
        alert("Failed to update character.");
      } else {
        console.log("Character updated successfully");
        await fetchCharacters();
        setShowCharacterModal(false);
        setEditingCharacter(null);
      }
    } else {
      // Create new character
      console.log("Creating new character...");
      const { error } = await supabase.from("characters").insert({
        ...characterData,
        user_id: user.id,
      });

      if (error) {
        console.error("Error creating character:", error);
        alert("Failed to create character.");
      } else {
        console.log("Character created successfully");
        await fetchCharacters();
        setShowCharacterModal(false);
      }
    }
  };

  const deleteCharacter = async (id: string) => {
    const { error } = await supabase.from("characters").delete().eq("id", id);

    if (error) {
      console.error("Error deleting character:", error);
      alert("Failed to delete character.");
    } else {
      await fetchCharacters();
      setDeleteConfirmCharacter(null);
    }
  };

  const saveReadingList = async (listData: Partial<ReadingList>) => {
    if (!user) return;

    if (editingList) {
      // Update existing list
      const { error } = await supabase
        .from("reading_lists")
        .update(listData)
        .eq("id", editingList.id);

      if (error) {
        console.error("Error updating reading list:", error);
        alert("Failed to update reading list.");
      } else {
        await fetchReadingLists();
        setShowListModal(false);
        setEditingList(null);
      }
    } else {
      // Create new list
      const { error } = await supabase.from("reading_lists").insert({
        ...listData,
        user_id: user.id,
      });

      if (error) {
        console.error("Error creating reading list:", error);
        alert("Failed to create reading list.");
      } else {
        await fetchReadingLists();
        setShowListModal(false);
      }
    }
  };

  const deleteReadingList = async (id: string) => {
    if (!confirm("Are you sure you want to delete this reading list?")) return;

    const { error } = await supabase
      .from("reading_lists")
      .delete()
      .eq("id", id);

    if (error) {
      console.error("Error deleting reading list:", error);
      alert("Failed to delete reading list.");
    } else {
      await fetchReadingLists();
      if (selectedList?.id === id) {
        setSelectedList(null);
      }
    }
  };

  const createSeries = async (
    seriesData: Omit<BookSeries, "id" | "user_id" | "created_at" | "updated_at">
  ) => {
    if (!user) return;

    const { error } = await supabase.from("book_series").insert({
      ...seriesData,
      user_id: user.id,
    });

    if (error) {
      console.error("Error creating series:", error);
      alert("Failed to create series.");
    } else {
      await fetchSeries();
    }
  };

  const deleteSeries = async (id: string) => {
    if (
      !confirm(
        "Are you sure you want to delete this series? Books will not be deleted."
      )
    )
      return;

    const { error } = await supabase.from("book_series").delete().eq("id", id);

    if (error) {
      console.error("Error deleting series:", error);
      alert("Failed to delete series.");
    } else {
      await fetchSeries();
    }
  };

  const assignBookToSeries = async (
    bookId: string,
    seriesId: string,
    order: number
  ) => {
    const { error } = await supabase
      .from("books")
      .update({ series_id: seriesId, series_order: order })
      .eq("id", bookId);

    if (error) {
      console.error("Error assigning book to series:", error);
      alert("Failed to assign book to series.");
    } else {
      await fetchBooks();
      await fetchSeries();
    }
  };

  const syncExistingBooksToSeries = async () => {
    if (!user) return;

    console.log("🔄 Starting sync of existing books to series...");
    let totalMatched = 0;
    let totalUpdated = 0;

    for (const bookSeries of series) {
      // Find books with matching series name but no series_id
      const matchingBooks = books.filter(
        (book) =>
          book.series &&
          book.series.toLowerCase() === bookSeries.name.toLowerCase() &&
          !book.series_id
      );

      console.log(
        `📚 Found ${matchingBooks.length} books matching "${bookSeries.name}"`
      );

      for (const book of matchingBooks) {
        const { error } = await supabase
          .from("books")
          .update({ series_id: bookSeries.id })
          .eq("id", book.id);

        if (error) {
          console.error(`❌ Error updating ${book.title}:`, error);
        } else {
          console.log(`✅ Linked "${book.title}" to "${bookSeries.name}"`);
          totalUpdated++;
        }
      }

      totalMatched += matchingBooks.length;
    }

    if (totalMatched === 0) {
      alert("No existing books found to sync. All books are already linked!");
    } else {
      alert(
        `✅ Successfully linked ${totalUpdated} out of ${totalMatched} existing books to series!`
      );
      await fetchBooks();
      await fetchSeries();
    }
  };

  const checkAchievements = async (currentXp: number) => {
    if (!user || !userGamification) return;

    for (const achievement of achievements) {
      // Check if already unlocked
      const alreadyUnlocked = userAchievements.some(
        (ua) => ua.achievement_id === achievement.id
      );
      if (alreadyUnlocked) continue;

      let shouldUnlock = false;

      switch (achievement.requirement_type) {
        case "books_completed":
          shouldUnlock =
            userGamification.total_books_completed >=
            achievement.requirement_value;
          break;
        case "pages_read":
          shouldUnlock =
            userGamification.total_pages_read >= achievement.requirement_value;
          break;
        case "streak":
          shouldUnlock =
            userGamification.streak_days >= achievement.requirement_value;
          break;
        // Add more types as needed
      }

      if (shouldUnlock) {
        // Unlock achievement
        await supabase.from("user_achievements").insert({
          user_id: user.id,
          achievement_id: achievement.id,
        });

        // Add XP reward
        await supabase
          .from("user_gamification")
          .update({
            xp: currentXp + achievement.xp_reward,
          })
          .eq("user_id", user.id);

        // Show notification
        alert(
          `🎉 Achievement Unlocked: ${achievement.name}!\n${achievement.description}\n+${achievement.xp_reward} XP`
        );
      }
    }
  };

  const addBookToList = async (listId: string, bookId: string) => {
    // Get current max position for the list
    const { data: existingBooks } = await supabase
      .from("list_books")
      .select("position")
      .eq("list_id", listId)
      .order("position", { ascending: false })
      .limit(1);

    const nextPosition =
      existingBooks && existingBooks.length > 0
        ? existingBooks[0].position + 1
        : 0;

    const { error } = await supabase.from("list_books").insert({
      list_id: listId,
      book_id: bookId,
      position: nextPosition,
    });

    if (error) {
      console.error("Error adding book to list:", error);
      alert("Failed to add book to list.");
    }
  };

  const removeBookFromList = async (listId: string, bookId: string) => {
    const { error } = await supabase
      .from("list_books")
      .delete()
      .eq("list_id", listId)
      .eq("book_id", bookId);

    if (error) {
      console.error("Error removing book from list:", error);
      alert("Failed to remove book from list.");
    }
  };

  // Quote Management Functions
  const fetchQuotes = async () => {
    if (!user) return;

    const { data, error } = await supabase
      .from("quotes")
      .select("*")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false });

    if (error) {
      console.error("Error fetching quotes:", error);
    } else {
      setQuotes(data || []);
    }
  };

  const saveQuote = async (quoteData: Partial<Quote>) => {
    if (!user) return;

    if (quoteData.id) {
      // Update existing quote
      const { error } = await supabase
        .from("quotes")
        .update(quoteData)
        .eq("id", quoteData.id);

      if (error) {
        console.error("Error updating quote:", error);
        alert("Failed to update quote.");
      } else {
        await fetchQuotes();
      }
    } else {
      // Insert new quote
      const { error } = await supabase
        .from("quotes")
        .insert({ ...quoteData, user_id: user.id });

      if (error) {
        console.error("Error creating quote:", error);
        alert("Failed to create quote.");
      } else {
        await fetchQuotes();
      }
    }
  };

  const deleteQuote = async (id: string) => {
    const { error } = await supabase.from("quotes").delete().eq("id", id);

    if (error) {
      console.error("Error deleting quote:", error);
      alert("Failed to delete quote.");
    } else {
      await fetchQuotes();
    }
  };

  const fetchBookmarks = async () => {
    if (!user) return;

    const { data, error } = await supabase
      .from("bookmarks")
      .select("*")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false });

    if (error) {
      console.error("Error fetching bookmarks:", error);
    } else {
      setBookmarks(data || []);
    }
  };

  const saveBookmark = async (bookmarkData: Partial<Bookmark>) => {
    if (!user) return;

    // If marking as current, unmark all other bookmarks for this book
    if (bookmarkData.is_current && bookmarkData.book_id) {
      await supabase
        .from("bookmarks")
        .update({ is_current: false })
        .eq("book_id", bookmarkData.book_id)
        .eq("user_id", user.id);
    }

    if (bookmarkData.id) {
      // Update existing bookmark
      const { error } = await supabase
        .from("bookmarks")
        .update(bookmarkData)
        .eq("id", bookmarkData.id);

      if (error) {
        console.error("Error updating bookmark:", error);
        alert("Failed to update bookmark.");
      } else {
        await fetchBookmarks();
      }
    } else {
      // Insert new bookmark
      const { error } = await supabase
        .from("bookmarks")
        .insert({ ...bookmarkData, user_id: user.id });

      if (error) {
        console.error("Error creating bookmark:", error);
        alert("Failed to create bookmark.");
      } else {
        await fetchBookmarks();
      }
    }
  };

  const deleteBookmark = async (id: string) => {
    const { error } = await supabase.from("bookmarks").delete().eq("id", id);

    if (error) {
      console.error("Error deleting bookmark:", error);
      alert("Failed to delete bookmark.");
    } else {
      await fetchBookmarks();
    }
  };

  const deleteBook = async (id: string) => {
    if (
      !confirm(
        "Are you sure you want to delete this book from your collection?"
      )
    )
      return;

    const { error } = await supabase.from("books").delete().eq("id", id);

    if (error) {
      console.error("Error deleting book:", error);
      alert("Failed to delete book.");
    }
  };

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    setBooks([]);
  };

  if (loading) {
    return (
      <div className="loading-screen animate-fade-in">
        <div style={{ textAlign: "center" }}>
          <BookOpen
            size={64}
            className="animate-bounce"
            style={{ marginBottom: "20px", color: "var(--accent-gold)" }}
          />
          <div className="animate-pulse">Loading your library...</div>
        </div>
      </div>
    );
  }

  if (!user) {
    return <AuthScreen onShowAuth={() => setShowAuthModal(true)} />;
  }

  return (
    <div className="app-container">
      <header className="app-header">
        <div>
          <h1 className="header-title">WARHAMMER 40K LIBRARY</h1>
          <div className="header-subtitle">
            In the grim darkness of the far future, there are only books...
          </div>
        </div>
        <div className="header-user-info">
          <button
            onClick={() => setShowListsView(!showListsView)}
            className="btn-lists"
            aria-label="View reading lists"
            title="Reading Lists"
          >
            <List size={18} /> Lists ({readingLists.length})
          </button>
          <button
            onClick={() => setShowSeriesView(true)}
            className="btn-series"
            aria-label="View book series"
            title="Book Series"
          >
            <BookMarked size={18} /> Series ({series.length})
          </button>
          <button
            onClick={() => setShowCharactersView(!showCharactersView)}
            className="btn-characters"
            aria-label="View characters"
            title="Character Database"
          >
            <Users size={18} /> Characters ({characters.length})
          </button>
          <button
            onClick={() => setShowNetworkView(!showNetworkView)}
            className="btn-network"
            aria-label="View network visualization"
            title="Network Visualization"
          >
            <Network size={18} /> Network
          </button>
          <button
            onClick={() => setShowRecommendations(!showRecommendations)}
            className="btn-recommendations"
            aria-label="View book recommendations"
            title="Book Recommendations"
          >
            <Lightbulb size={18} /> Recommendations
          </button>
          <button
            onClick={() => setShowCalendar(!showCalendar)}
            className="btn-calendar"
            aria-label="View reading calendar"
            title="Reading Calendar"
          >
            <Calendar size={18} /> Calendar
          </button>
          <button
            onClick={() => setShowSearchModal(true)}
            className="btn-search"
            aria-label="Advanced search"
            title="Search & Filter Books"
          >
            <Search size={18} /> Search
          </button>
          <button
            onClick={() => setShowGoalModal(true)}
            className="btn-goal"
            aria-label="Set reading goal"
            title="Set Reading Goal"
          >
            🎯 {readingGoal ? readingGoal.target_books : "Goal"}
          </button>
          <button
            onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
            className="btn-theme-toggle"
            aria-label="Toggle theme"
          >
            {theme === "dark" ? <Sun size={18} /> : <Moon size={18} />}
          </button>
          <span className="user-email">{user.email}</span>
          <button onClick={handleSignOut} className="btn-sign-out">
            <LogOut size={16} /> Sign Out
          </button>
        </div>
      </header>

      <div className="main-content">
        <div className="stats-grid">
          {[
            {
              label: "Total Books",
              value: stats.total,
              icon: BookIcon,
              color: "#ffd700",
            },
            {
              label: "Completed",
              value: stats.completed,
              icon: CheckCircle,
              color: "#00ff00",
            },
            {
              label: "Reading",
              value: stats.reading,
              icon: BookOpen,
              color: "#ffa500",
            },
            {
              label: "Unread",
              value: stats.unread,
              icon: Clock,
              color: "#ff4444",
            },
            {
              label: "Avg Rating",
              value:
                stats.averageRating > 0
                  ? stats.averageRating.toFixed(1)
                  : "N/A",
              icon: Star,
              color: "#ffd700",
            },
          ].map((stat, i) => (
            <div key={i} className="stat-card">
              <stat.icon className="stat-icon" />
              <div className="stat-value">{stat.value}</div>
              <div className="stat-label">{stat.label}</div>
            </div>
          ))}
        </div>

        <div className="controls-section">
          <button onClick={() => setShowModal(true)} className="btn-add-book">
            <Plus size={20} /> Add Book
          </button>

          <button
            onClick={() => {
              if (viewMode === "grid") setViewMode("network");
              else if (viewMode === "network") setViewMode("stats");
              else setViewMode("grid");
            }}
            className="btn-view-mode"
          >
            {viewMode === "grid" ? (
              <>
                <Network size={20} /> Network View
              </>
            ) : viewMode === "network" ? (
              <>
                <BarChart3 size={20} /> Stats View
              </>
            ) : (
              <>
                <Grid size={20} /> Grid View
              </>
            )}
          </button>

          <div className="sort-container">
            <label htmlFor="sort-select" className="sort-label">
              Sort by:
            </label>
            <select
              id="sort-select"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="sort-select"
            >
              <option value="dateAdded">Date Added (Newest)</option>
              <option value="titleAZ">Title (A-Z)</option>
              <option value="titleZA">Title (Z-A)</option>
              <option value="author">Author</option>
              <option value="rating">Rating (Highest)</option>
              <option value="dateCompleted">Completion Date</option>
            </select>
          </div>

          <div className="search-container">
            <Search className="search-icon" size={20} />
            <input
              type="text"
              placeholder="Search books, authors, series..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="search-input"
            />
          </div>

          <button
            onClick={() => setShowAnalytics(true)}
            className="btn-analytics"
            title="View reading analytics"
            style={{
              background: "linear-gradient(135deg, #8b4513 0%, #d2691e 100%)",
              color: "white",
              border: "none",
              padding: "10px 16px",
              borderRadius: "8px",
              cursor: "pointer",
              fontSize: "0.95em",
              fontWeight: "600",
              display: "flex",
              alignItems: "center",
              gap: "8px",
              transition: "all 0.3s ease",
            }}
          >
            <BarChart3 size={20} /> Analytics
          </button>

          <button
            onClick={() => setShowAIAssistant(true)}
            className="btn-ai-assistant"
            title="AI Assistant"
            style={{
              background: "linear-gradient(135deg, #FFD700 0%, #FFA500 100%)",
              color: "#0a0a0a",
              border: "none",
              padding: "10px 16px",
              borderRadius: "8px",
              cursor: "pointer",
              fontSize: "0.95em",
              fontWeight: "600",
              display: "flex",
              alignItems: "center",
              gap: "8px",
              transition: "all 0.3s ease",
            }}
          >
            <Sparkles size={20} /> AI Assistant
          </button>

          {/* Gamification Display */}
          {userGamification && (
            <div
              onClick={() => setShowAchievementsModal(true)}
              style={{
                padding: "8px 14px",
                background: "linear-gradient(135deg, #4a0e4e 0%, #81118f 100%)",
                borderRadius: "8px",
                display: "flex",
                alignItems: "center",
                gap: "12px",
                cursor: "pointer",
                transition: "all 0.3s ease",
                border: "2px solid rgba(129, 17, 143, 0.3)",
              }}
              title="View achievements"
            >
              <div
                style={{ display: "flex", alignItems: "center", gap: "6px" }}
              >
                <Trophy size={18} style={{ color: "#FFD700" }} />
                <span
                  style={{
                    fontSize: "0.9em",
                    fontWeight: "600",
                    color: "white",
                  }}
                >
                  Level {userGamification.level}
                </span>
              </div>

              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: "4px",
                  minWidth: "120px",
                }}
              >
                <div
                  style={{
                    height: "6px",
                    background: "rgba(255,255,255,0.2)",
                    borderRadius: "3px",
                    overflow: "hidden",
                    position: "relative",
                  }}
                >
                  <div
                    style={{
                      position: "absolute",
                      left: 0,
                      top: 0,
                      bottom: 0,
                      width: `${Math.min(
                        100,
                        (userGamification.xp % 1000) / 10
                      )}%`,
                      background:
                        "linear-gradient(90deg, #FFD700 0%, #FFA500 100%)",
                      transition: "width 0.3s ease",
                    }}
                  />
                </div>
                <span
                  style={{ fontSize: "0.75em", color: "rgba(255,255,255,0.8)" }}
                >
                  {userGamification.xp} XP
                </span>
              </div>

              {userGamification.streak_days > 0 && (
                <div
                  style={{ display: "flex", alignItems: "center", gap: "4px" }}
                >
                  <Flame size={16} style={{ color: "#FF6B6B" }} />
                  <span
                    style={{
                      fontSize: "0.85em",
                      color: "#FF6B6B",
                      fontWeight: "600",
                    }}
                  >
                    {userGamification.streak_days}
                  </span>
                </div>
              )}
            </div>
          )}

          <button
            onClick={exportCollection}
            className="btn-export"
            title="Export collection to JSON"
          >
            <Download size={20} /> Export
          </button>

          <label className="btn-import" title="Import collection from JSON">
            <Upload size={20} /> Import
            <input
              type="file"
              accept=".json"
              onChange={importCollection}
              className="import-file-input"
              aria-label="Import collection from JSON file"
              title="Import collection from JSON file"
            />
          </label>
        </div>

        {viewMode === "grid" && (
          <>
            <div className="filter-buttons">
              {(
                ["all", "unread", "reading", "completed"] as FilterStatus[]
              ).map((status) => (
                <button
                  key={status}
                  onClick={() => setFilterStatus(status)}
                  className={`filter-btn ${
                    filterStatus === status
                      ? "filter-btn-active"
                      : "filter-btn-inactive"
                  }`}
                >
                  {status === "all" ? "All Books" : status}
                </button>
              ))}
            </div>

            {categories.length > 0 && (
              <div className="categories-section">
                <h3 className="categories-title">CATEGORIES</h3>
                <div className="categories-buttons">
                  <button
                    onClick={() => setCurrentCategory("all")}
                    className={`category-btn ${
                      currentCategory === "all"
                        ? "category-btn-active"
                        : "category-btn-inactive"
                    }`}
                  >
                    All Categories
                  </button>
                  {categories.map((cat) => (
                    <button
                      key={cat.name}
                      onClick={() => setCurrentCategory(cat.name)}
                      className={`category-btn ${
                        currentCategory === cat.name
                          ? "category-btn-active"
                          : "category-btn-inactive"
                      }`}
                    >
                      {cat.name} ({cat.count})
                    </button>
                  ))}
                </div>
              </div>
            )}
          </>
        )}

        {viewMode === "network" && books.length > 0 && (
          <div className="network-filters">
            {(
              ["all", "series", "characters", "timeline"] as NetworkFilter[]
            ).map((filter) => (
              <button
                key={filter}
                onClick={() => setNetworkFilter(filter)}
                className={`network-filter-btn ${
                  networkFilter === filter
                    ? "network-filter-active"
                    : "network-filter-inactive"
                }`}
              >
                {filter}
              </button>
            ))}
          </div>
        )}

        {showListsView ? (
          <ReadingListsView
            lists={readingLists}
            books={books}
            onAddList={() => {
              setEditingList(null);
              setShowListModal(true);
            }}
            onEditList={(list) => {
              setEditingList(list);
              setShowListModal(true);
            }}
            onDeleteList={deleteReadingList}
            onAddBookToList={addBookToList}
            onRemoveBookFromList={removeBookFromList}
          />
        ) : showCalendar ? (
          <CalendarView books={books} />
        ) : showRecommendations ? (
          <RecommendationsView books={books} />
        ) : showNetworkView ? (
          <NetworkView books={books} characters={characters} />
        ) : showCharactersView ? (
          <CharactersView
            characters={characters}
            books={books}
            onAddCharacter={() => {
              setEditingCharacter(null);
              setShowCharacterModal(true);
            }}
            onEditCharacter={(character) => {
              setEditingCharacter(character);
              setShowCharacterModal(true);
            }}
            onDeleteCharacter={(id) => setDeleteConfirmCharacter(id)}
          />
        ) : viewMode === "grid" ? (
          <div className="books-grid">
            {sortedBooks.length === 0 ? (
              <div className="empty-state">
                <h3 className="empty-state-title">
                  {books.length === 0
                    ? "Start Your Collection"
                    : "No Books Found"}
                </h3>
                <p className="empty-state-text">
                  {books.length === 0
                    ? "Add your first Warhammer 40K book!"
                    : "Try adjusting your filters"}
                </p>
              </div>
            ) : (
              sortedBooks.map((book) => (
                <BookCard
                  key={book.id}
                  book={book}
                  onUpdateStatus={updateBookStatus}
                  onUpdateRating={updateBookRating}
                  onUpdatePages={updatePagesRead}
                  onDelete={deleteBook}
                  onEdit={(book) => {
                    setEditingBook(book);
                    setShowEditModal(true);
                  }}
                  onQuotes={(book) => {
                    setSelectedBookForQuotes(book);
                    setShowQuotesModal(true);
                  }}
                  onBookmarks={(book) => {
                    setSelectedBookForBookmarks(book);
                    setShowBookmarksModal(true);
                  }}
                />
              ))
            )}
          </div>
        ) : viewMode === "network" ? (
          <div className="network-container">
            <canvas ref={canvasRef} className="network-canvas" />
          </div>
        ) : (
          <StatsView books={books} readingGoal={readingGoal} />
        )}
      </div>

      {showModal && (
        <AddBookModal onClose={() => setShowModal(false)} onAdd={addBook} />
      )}
      {showEditModal && editingBook && (
        <EditBookModal
          book={editingBook}
          onClose={() => {
            setShowEditModal(false);
            setEditingBook(null);
          }}
          onEdit={editBook}
        />
      )}
      {showAuthModal && (
        <AuthModal
          mode={authMode}
          onClose={() => setShowAuthModal(false)}
          onSwitchMode={() =>
            setAuthMode(authMode === "signin" ? "signup" : "signin")
          }
        />
      )}
      {showGoalModal && (
        <ReadingGoalModal
          currentGoal={readingGoal}
          onClose={() => setShowGoalModal(false)}
          onSave={saveReadingGoal}
        />
      )}
      {showSearchModal && (
        <SearchModal books={books} onClose={() => setShowSearchModal(false)} />
      )}
      {showQuotesModal && selectedBookForQuotes && (
        <QuotesModal
          book={selectedBookForQuotes}
          quotes={quotes}
          onClose={() => {
            setShowQuotesModal(false);
            setSelectedBookForQuotes(null);
          }}
          onSave={saveQuote}
          onDelete={deleteQuote}
        />
      )}
      {showBookmarksModal && selectedBookForBookmarks && (
        <BookmarksModal
          book={selectedBookForBookmarks}
          bookmarks={bookmarks}
          onClose={() => {
            setShowBookmarksModal(false);
            setSelectedBookForBookmarks(null);
          }}
          onSave={saveBookmark}
          onDelete={deleteBookmark}
        />
      )}
      <AIAssistantModal
        isOpen={showAIAssistant}
        onClose={() => setShowAIAssistant(false)}
        books={books}
        user={user}
      />
      <ReadingAnalyticsModal
        isOpen={showAnalytics}
        onClose={() => setShowAnalytics(false)}
        books={books}
      />
      <SeriesModal
        isOpen={showSeriesView}
        onClose={() => setShowSeriesView(false)}
        series={series}
        books={books}
        onCreateSeries={createSeries}
        onDeleteSeries={deleteSeries}
        onAssignBook={assignBookToSeries}
        onSyncExistingBooks={syncExistingBooksToSeries}
      />
      <AchievementsModal
        isOpen={showAchievementsModal}
        onClose={() => setShowAchievementsModal(false)}
        achievements={achievements}
        userAchievements={userAchievements}
        userGamification={userGamification}
      />
      {showCharacterModal && (
        <CharacterModal
          character={editingCharacter}
          books={books}
          onClose={() => {
            setShowCharacterModal(false);
            setEditingCharacter(null);
          }}
          onSave={saveCharacter}
        />
      )}
      {showListModal && (
        <ListModal
          list={editingList}
          onClose={() => {
            setShowListModal(false);
            setEditingList(null);
          }}
          onSave={saveReadingList}
        />
      )}

      {deleteConfirmCharacter && (
        <div
          className="modal-overlay"
          onClick={() => setDeleteConfirmCharacter(null)}
        >
          <div
            className="modal-content delete-confirm-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 className="modal-title">⚠️ Delete Character</h2>
            <p className="delete-confirm-text">
              Are you sure you want to delete this character? This action cannot
              be undone.
            </p>
            <div className="delete-confirm-actions">
              <button
                onClick={() => setDeleteConfirmCharacter(null)}
                className="btn-cancel btn-flex"
              >
                Cancel
              </button>
              <button
                onClick={() => deleteCharacter(deleteConfirmCharacter)}
                className="btn-delete btn-flex"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

// Stats View Component
const StatsView: React.FC<{
  books: Book[];
  readingGoal: ReadingGoal | null;
}> = ({ books, readingGoal }) => {
  const currentYear = new Date().getFullYear();

  const yearStats = useMemo(() => {
    const booksThisYear = books.filter((b) => {
      if (!b.date_completed) return false;
      const completedYear = new Date(b.date_completed).getFullYear();
      return completedYear === currentYear;
    });

    const totalPages = booksThisYear.reduce(
      (sum, b) => sum + (b.total_pages || 0),
      0
    );
    const avgRating =
      booksThisYear.filter((b) => b.rating).length > 0
        ? booksThisYear.reduce((sum, b) => sum + (b.rating || 0), 0) /
          booksThisYear.filter((b) => b.rating).length
        : 0;

    // Author stats
    const authorCounts = books.reduce((acc, book) => {
      acc[book.author] = (acc[book.author] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    const topAuthors = Object.entries(authorCounts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5);

    // Monthly breakdown
    const monthlyData = Array(12).fill(0);
    booksThisYear.forEach((book) => {
      if (book.date_completed) {
        const month = new Date(book.date_completed).getMonth();
        monthlyData[month]++;
      }
    });

    // Reading streak
    const completedBooks = books
      .filter((b) => b.date_completed)
      .sort(
        (a, b) =>
          new Date(b.date_completed!).getTime() -
          new Date(a.date_completed!).getTime()
      );

    let currentStreak = 0;
    if (completedBooks.length > 0) {
      const today = new Date();
      let checkDate = new Date(completedBooks[0].date_completed!);

      if (
        Math.abs(today.getTime() - checkDate.getTime()) /
          (1000 * 60 * 60 * 24) <=
        30
      ) {
        currentStreak = 1;
        for (let i = 1; i < completedBooks.length; i++) {
          const prevDate = new Date(completedBooks[i - 1].date_completed!);
          const currDate = new Date(completedBooks[i].date_completed!);
          const daysDiff =
            Math.abs(prevDate.getTime() - currDate.getTime()) /
            (1000 * 60 * 60 * 24);
          if (daysDiff <= 30) currentStreak++;
          else break;
        }
      }
    }

    return {
      booksCompleted: booksThisYear.length,
      totalPages,
      avgRating,
      topAuthors,
      monthlyData,
      currentStreak,
    };
  }, [books, currentYear]);

  const monthNames = [
    "Jan",
    "Feb",
    "Mar",
    "Apr",
    "May",
    "Jun",
    "Jul",
    "Aug",
    "Sep",
    "Oct",
    "Nov",
    "Dec",
  ];
  const maxMonthlyBooks = Math.max(...yearStats.monthlyData, 1);

  return (
    <div className="stats-view">
      <h2 className="stats-title">{currentYear} Reading Statistics</h2>

      {readingGoal && (
        <div className="reading-goal-card">
          <div className="goal-header">
            <h3 className="goal-title">🎯 {currentYear} Reading Goal</h3>
            <div className="goal-progress-text">
              {yearStats.booksCompleted} / {readingGoal.target_books} books
            </div>
          </div>
          <div className="goal-progress-bar">
            <div
              className="goal-progress-fill"
              style={{
                width: `${Math.min(
                  (yearStats.booksCompleted / readingGoal.target_books) * 100,
                  100
                )}%`,
              }}
            ></div>
          </div>
          <div className="goal-footer">
            <span className="goal-percentage">
              {Math.round(
                (yearStats.booksCompleted / readingGoal.target_books) * 100
              )}
              % Complete
            </span>
            {readingGoal.target_books > yearStats.booksCompleted && (
              <span className="goal-remaining">
                {readingGoal.target_books - yearStats.booksCompleted} books to
                go!
              </span>
            )}
            {yearStats.booksCompleted >= readingGoal.target_books && (
              <span className="goal-achieved">🎉 Goal Achieved!</span>
            )}
          </div>
        </div>
      )}

      <div className="stats-overview">
        <div className="stat-box">
          <BookIcon size={32} className="stat-box-icon" />
          <div className="stat-box-value">{yearStats.booksCompleted}</div>
          <div className="stat-box-label">Books Completed</div>
        </div>

        <div className="stat-box">
          <BookOpen size={32} className="stat-box-icon" />
          <div className="stat-box-value">
            {yearStats.totalPages.toLocaleString()}
          </div>
          <div className="stat-box-label">Pages Read</div>
        </div>

        <div className="stat-box">
          <Star size={32} className="stat-box-icon" />
          <div className="stat-box-value">
            {yearStats.avgRating > 0 ? yearStats.avgRating.toFixed(1) : "N/A"}
          </div>
          <div className="stat-box-label">Average Rating</div>
        </div>

        <div className="stat-box">
          <TrendingUp size={32} className="stat-box-icon" />
          <div className="stat-box-value">{yearStats.currentStreak}</div>
          <div className="stat-box-label">Month Streak</div>
        </div>
      </div>

      <div className="stats-charts">
        <div className="chart-section">
          <h3 className="chart-title">Books Per Month</h3>
          <div className="bar-chart">
            {yearStats.monthlyData.map((count, index) => (
              <div key={index} className="bar-container">
                <div className="bar-label-top">{count > 0 ? count : ""}</div>
                <div
                  className="bar"
                  style={{
                    height: `${(count / maxMonthlyBooks) * 200}px`,
                    backgroundColor: count > 0 ? "#ffd700" : "#333",
                  }}
                ></div>
                <div className="bar-label">{monthNames[index]}</div>
              </div>
            ))}
          </div>
        </div>

        <div className="chart-section">
          <h3 className="chart-title">Top Authors</h3>
          <div className="top-authors-list">
            {yearStats.topAuthors.length > 0 ? (
              yearStats.topAuthors.map(([author, count], index) => (
                <div key={author} className="author-stat-item">
                  <div className="author-stat-rank">#{index + 1}</div>
                  <div className="author-stat-info">
                    <div className="author-stat-name">{author}</div>
                    <div className="author-stat-bar-bg">
                      <div
                        className="author-stat-bar"
                        style={{
                          width: `${
                            (count / yearStats.topAuthors[0][1]) * 100
                          }%`,
                        }}
                      ></div>
                    </div>
                  </div>
                  <div className="author-stat-count">
                    {count} {count === 1 ? "book" : "books"}
                  </div>
                </div>
              ))
            ) : (
              <p className="empty-stats">No books yet. Start reading!</p>
            )}
          </div>
        </div>
      </div>

      <div className="stats-insights">
        <h3 className="chart-title">Reading Insights</h3>
        <div className="insights-grid">
          {yearStats.booksCompleted > 0 && (
            <div className="insight-card">
              <Calendar size={24} />
              <p>
                You've completed <strong>{yearStats.booksCompleted}</strong>{" "}
                books this year!
              </p>
            </div>
          )}
          {yearStats.totalPages > 1000 && (
            <div className="insight-card">
              <BookOpen size={24} />
              <p>
                You've read over{" "}
                <strong>
                  {Math.floor(yearStats.totalPages / 1000)}K pages
                </strong>{" "}
                this year!
              </p>
            </div>
          )}
          {yearStats.currentStreak > 0 && (
            <div className="insight-card">
              <TrendingUp size={24} />
              <p>
                You're on a <strong>{yearStats.currentStreak}-month</strong>{" "}
                reading streak!
              </p>
            </div>
          )}
          {yearStats.avgRating >= 4 && (
            <div className="insight-card">
              <Star size={24} />
              <p>
                Your average rating is{" "}
                <strong>{yearStats.avgRating.toFixed(1)} stars</strong>!
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

// Helper function to format date and calculate reading duration
const formatDate = (dateString: string | null) => {
  if (!dateString) return null;
  const date = new Date(dateString);
  return date.toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
};

const calculateReadingDuration = (
  startDate: string | null,
  endDate: string | null
) => {
  if (!startDate || !endDate) return null;
  const start = new Date(startDate);
  const end = new Date(endDate);
  const diffTime = Math.abs(end.getTime() - start.getTime());
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  return diffDays;
};

// Simple Markdown Parser
const parseMarkdown = (text: string): string => {
  if (!text) return "";

  let html = text;

  // Bold: **text** or __text__
  html = html.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
  html = html.replace(/__([^_]+)__/g, "<strong>$1</strong>");

  // Italic: *text* or _text_
  html = html.replace(/\*([^*]+)\*/g, "<em>$1</em>");
  html = html.replace(/_([^_]+)_/g, "<em>$1</em>");

  // Code: `code`
  html = html.replace(/`([^`]+)`/g, "<code>$1</code>");

  // Line breaks
  html = html.replace(/\n/g, "<br>");

  // Unordered lists: - item or * item
  html = html.replace(/^[\-\*]\s+(.+)$/gm, "<li>$1</li>");
  html = html.replace(/(<li>.*<\/li>)/s, "<ul>$1</ul>");

  return html;
};

// Star Rating Component
const StarRating: React.FC<{
  rating: number;
  onRate: (rating: number) => void;
  readonly?: boolean;
}> = ({ rating, onRate, readonly = false }) => {
  return (
    <div className="star-rating">
      {[1, 2, 3, 4, 5].map((star) => (
        <Star
          key={star}
          size={18}
          className={`star ${star <= rating ? "star-filled" : "star-empty"}`}
          onClick={() => !readonly && onRate(star)}
          style={{ cursor: readonly ? "default" : "pointer" }}
        />
      ))}
    </div>
  );
};

// Book Card Component
const BookCard: React.FC<{
  book: Book;
  onUpdateStatus: (id: string, status: string) => void;
  onUpdateRating: (id: string, rating: number) => void;
  onUpdatePages: (id: string, pages: number) => void;
  onDelete: (id: string) => void;
  onEdit: (book: Book) => void;
  onQuotes: (book: Book) => void;
  onBookmarks: (book: Book) => void;
}> = React.memo(
  ({
    book,
    onUpdateStatus,
    onUpdateRating,
    onUpdatePages,
    onDelete,
    onEdit,
    onQuotes,
    onBookmarks,
  }) => {
    const [showPageInput, setShowPageInput] = useState(false);
    const [pageInput, setPageInput] = useState("");

    const handleUpdatePages = () => {
      const pages = parseInt(pageInput);
      if (!isNaN(pages) && pages >= 0) {
        onUpdatePages(book.id, Math.min(pages, book.total_pages || pages));
        setShowPageInput(false);
        setPageInput("");
      }
    };

    const progressPercentage =
      book.total_pages && book.total_pages > 0
        ? Math.round((book.pages_read / book.total_pages) * 100)
        : 0;

    return (
      <div className="book-card animate-slide-in hover-lift">
        {book.cover_url && (
          <div className="book-cover-container">
            <img
              src={book.cover_url}
              alt={`${book.title} cover`}
              className="book-cover transition-all"
              onError={(e) => {
                e.currentTarget.style.display = "none";
              }}
            />
          </div>
        )}

        <div
          className={`book-status-badge ${
            book.status === "completed"
              ? "status-completed"
              : book.status === "reading"
              ? "status-reading"
              : "status-unread"
          }`}
        >
          {book.status}
        </div>

        <h3 className="book-title">{book.title}</h3>

        <StarRating
          rating={book.rating || 0}
          onRate={(rating) => onUpdateRating(book.id, rating)}
        />

        <p className="book-author">by {book.author}</p>

        {book.series && (
          <p className="book-series">
            {book.series} {book.series_number && `#${book.series_number}`}
          </p>
        )}

        {book.category && (
          <p className="book-category">Category: {book.category}</p>
        )}

        {book.timeline && (
          <p className="book-timeline">Timeline: {book.timeline}</p>
        )}

        {/* Reading Dates */}
        {(book.date_started || book.date_completed) && (
          <div className="book-dates">
            {book.date_started && (
              <p className="book-date-started">
                📅 Started: {formatDate(book.date_started)}
              </p>
            )}
            {book.date_completed && (
              <p className="book-date-completed">
                ✅ Completed: {formatDate(book.date_completed)}
              </p>
            )}
            {book.date_started && book.date_completed && (
              <p className="book-reading-duration">
                📖 Read in{" "}
                {calculateReadingDuration(
                  book.date_started,
                  book.date_completed
                )}{" "}
                days
              </p>
            )}
          </div>
        )}

        {book.characters && book.characters.length > 0 && (
          <div className="book-characters">
            <div className="characters-header">
              <Users size={14} />
              <span>Characters:</span>
            </div>
            <div className="characters-list">
              {book.characters.slice(0, 3).map((char, i) => (
                <span key={i} className="character-tag">
                  {char}
                </span>
              ))}
              {book.characters.length > 3 && (
                <span className="character-more">
                  +{book.characters.length - 3} more
                </span>
              )}
            </div>
          </div>
        )}

        {book.total_pages && book.status === "reading" && (
          <div className="reading-progress">
            <div className="progress-header">
              <span className="progress-label">Reading Progress</span>
              <span className="progress-percentage">{progressPercentage}%</span>
            </div>
            <div className="progress-bar-container">
              <div
                className="progress-bar-fill"
                style={{ width: `${progressPercentage}%` }}
              ></div>
            </div>
            <div className="progress-pages">
              {book.pages_read} / {book.total_pages} pages
            </div>
            {!showPageInput ? (
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  setShowPageInput(true);
                  setPageInput(book.pages_read.toString());
                }}
                className="btn-update-pages"
              >
                Update Pages
              </button>
            ) : (
              <div
                className="page-input-container"
                onClick={(e) => e.stopPropagation()}
              >
                <input
                  type="number"
                  value={pageInput}
                  onChange={(e) => setPageInput(e.target.value)}
                  className="page-input"
                  placeholder="Current page"
                  min="0"
                  max={book.total_pages || undefined}
                />
                <button onClick={handleUpdatePages} className="btn-save-pages">
                  Save
                </button>
                <button
                  onClick={() => {
                    setShowPageInput(false);
                    setPageInput("");
                  }}
                  className="btn-cancel-pages"
                >
                  Cancel
                </button>
              </div>
            )}
          </div>
        )}

        {book.notes && (
          <div
            className="book-notes"
            dangerouslySetInnerHTML={{ __html: parseMarkdown(book.notes) }}
          />
        )}

        <div className="book-actions">
          <button
            onClick={(e) => {
              e.stopPropagation();
              onEdit(book);
            }}
            className="btn-edit"
          >
            Edit
          </button>
          <button
            onClick={(e) => {
              e.stopPropagation();
              onQuotes(book);
            }}
            className="btn-quotes"
            title="View & Add Quotes"
          >
            💬 Quotes
          </button>
          <button
            onClick={(e) => {
              e.stopPropagation();
              onBookmarks(book);
            }}
            className="btn-bookmarks"
            title="Bookmarks & Notes"
          >
            🔖 Bookmarks
          </button>
          <button
            onClick={(e) => {
              e.stopPropagation();
              onUpdateStatus(book.id, book.status);
            }}
            className="btn-update-status"
          >
            Update Status
          </button>
          <button
            onClick={(e) => {
              e.stopPropagation();
              onDelete(book.id);
            }}
            className="btn-delete"
          >
            Delete
          </button>
        </div>
      </div>
    );
  }
);

// Auth Screen Component
const AuthScreen: React.FC<{ onShowAuth: () => void }> = () => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [mode, setMode] = useState<"signin" | "signup">("signin");

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      if (mode === "signup") {
        const { error } = await supabase.auth.signUp({ email, password });
        if (error) throw error;
        alert("Check your email for the confirmation link!");
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email,
          password,
        });
        if (error) throw error;
      }
    } catch (error: any) {
      alert(error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-screen">
      <div className="auth-container">
        <h1 className="auth-title">WARHAMMER 40K</h1>
        <p className="auth-subtitle">Book Collection Tracker</p>

        <form onSubmit={handleAuth} className="auth-form">
          <input
            type="email"
            placeholder="Email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="auth-input"
          />

          <input
            type="password"
            placeholder="Password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="auth-input"
          />

          <button type="submit" disabled={loading} className="auth-button">
            {mode === "signin" ? (
              <>
                <LogIn size={20} /> Sign In
              </>
            ) : (
              <>
                <UserPlus size={20} /> Sign Up
              </>
            )}
          </button>
        </form>

        <div className="auth-switch">
          <button
            onClick={() => setMode(mode === "signin" ? "signup" : "signin")}
            className="auth-switch-button"
          >
            {mode === "signin"
              ? "Don't have an account? Sign up"
              : "Already have an account? Sign in"}
          </button>
        </div>
      </div>
    </div>
  );
};

// Characters View Component
const CharactersView: React.FC<{
  characters: Character[];
  books: Book[];
  onAddCharacter: () => void;
  onEditCharacter: (character: Character) => void;
  onDeleteCharacter: (id: string) => void;
}> = ({
  characters,
  books,
  onAddCharacter,
  onEditCharacter,
  onDeleteCharacter,
}) => {
  const [selectedFaction, setSelectedFaction] = useState<string>("all");

  const factions = useMemo(() => {
    const factionSet = new Set(
      characters.map((c) => c.faction).filter(Boolean)
    );
    return Array.from(factionSet);
  }, [characters]);

  const filteredCharacters = useMemo(() => {
    if (selectedFaction === "all") return characters;
    return characters.filter((c) => c.faction === selectedFaction);
  }, [characters, selectedFaction]);

  const getCharacterBooks = (characterId: string) => {
    // This will be enhanced when we implement book_characters junction
    return books.filter((book) =>
      book.characters?.some(
        (name) =>
          characters.find((c) => c.id === characterId)?.name.toLowerCase() ===
          name.toLowerCase()
      )
    );
  };

  return (
    <div className="characters-view">
      <div className="characters-header">
        <h2 className="characters-title">👥 Character Database</h2>
        <button onClick={onAddCharacter} className="btn-add-character">
          <Plus size={20} /> Add Character
        </button>
      </div>

      {factions.length > 0 && (
        <div className="faction-filters">
          <button
            onClick={() => setSelectedFaction("all")}
            className={`faction-btn ${
              selectedFaction === "all" ? "faction-btn-active" : ""
            }`}
          >
            All Factions
          </button>
          {factions.map((faction) => (
            <button
              key={faction}
              onClick={() => setSelectedFaction(faction || "")}
              className={`faction-btn ${
                selectedFaction === faction ? "faction-btn-active" : ""
              }`}
            >
              {faction}
            </button>
          ))}
        </div>
      )}

      <div className="characters-grid">
        {filteredCharacters.length === 0 ? (
          <div className="empty-state">
            <h3 className="empty-state-title">No Characters Yet</h3>
            <p className="empty-state-text">
              Build your character database to track who appears in your books!
            </p>
          </div>
        ) : (
          filteredCharacters.map((character) => {
            const characterBooks = getCharacterBooks(character.id);
            const firstBook = character.first_appearance_book_id
              ? books.find((b) => b.id === character.first_appearance_book_id)
              : null;

            return (
              <div key={character.id} className="character-card">
                {character.image_url && (
                  <img
                    src={character.image_url}
                    alt={character.name}
                    className="character-image"
                  />
                )}
                <div className="character-content">
                  <h3 className="character-name">{character.name}</h3>
                  {character.faction && (
                    <div className="character-faction">
                      <span className="character-faction-label">Faction:</span>{" "}
                      {character.faction}
                    </div>
                  )}
                  {character.description && (
                    <p className="character-description">
                      {character.description}
                    </p>
                  )}
                  {firstBook && (
                    <div className="character-first-appearance">
                      <span className="character-first-label">
                        First Appearance:
                      </span>{" "}
                      {firstBook.title}
                    </div>
                  )}
                  <div className="character-books-count">
                    Appears in {characterBooks.length} book
                    {characterBooks.length !== 1 ? "s" : ""}
                  </div>
                  <div className="character-actions">
                    <button
                      onClick={() => onEditCharacter(character)}
                      className="btn-edit-character"
                    >
                      Edit
                    </button>
                    <button
                      onClick={() => onDeleteCharacter(character.id)}
                      className="btn-delete-character"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};

// Reading Goal Modal Component
const ReadingGoalModal: React.FC<{
  currentGoal: ReadingGoal | null;
  onClose: () => void;
  onSave: (targetBooks: number) => void;
}> = ({ currentGoal, onClose, onSave }) => {
  const [targetBooks, setTargetBooks] = useState<number>(
    currentGoal?.target_books || 12
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (targetBooks > 0) {
      onSave(targetBooks);
    }
  };

  const currentYear = new Date().getFullYear();

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div onClick={(e) => e.stopPropagation()} className="modal-content">
        <h2 className="modal-title">🎯 SET {currentYear} READING GOAL</h2>

        <form onSubmit={handleSubmit}>
          <div className="form-field">
            <label htmlFor="target-books-input">Books to Read This Year</label>
            <input
              id="target-books-input"
              type="number"
              min="1"
              max="365"
              value={targetBooks}
              onChange={(e) => setTargetBooks(parseInt(e.target.value) || 1)}
              required
              aria-label="Books to read this year"
            />
          </div>

          <div className="goal-suggestions">
            <p className="goal-suggestion-label">Quick Goals:</p>
            <div className="goal-suggestion-buttons">
              <button
                type="button"
                onClick={() => setTargetBooks(12)}
                className="btn-goal-suggestion"
              >
                12 (1/month)
              </button>
              <button
                type="button"
                onClick={() => setTargetBooks(24)}
                className="btn-goal-suggestion"
              >
                24 (2/month)
              </button>
              <button
                type="button"
                onClick={() => setTargetBooks(52)}
                className="btn-goal-suggestion"
              >
                52 (1/week)
              </button>
              <button
                type="button"
                onClick={() => setTargetBooks(100)}
                className="btn-goal-suggestion"
              >
                100 (Challenge!)
              </button>
            </div>
          </div>

          <div className="modal-actions">
            <button type="button" onClick={onClose} className="btn-cancel">
              Cancel
            </button>
            <button type="submit" className="btn-submit">
              {currentGoal ? "Update Goal" : "Set Goal"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

// Reading Lists View Component
const ReadingListsView: React.FC<{
  lists: ReadingList[];
  books: Book[];
  onAddList: () => void;
  onEditList: (list: ReadingList) => void;
  onDeleteList: (id: string) => void;
  onAddBookToList: (listId: string, bookId: string) => void;
  onRemoveBookFromList: (listId: string, bookId: string) => void;
}> = ({
  lists,
  books,
  onAddList,
  onEditList,
  onDeleteList,
  onAddBookToList,
  onRemoveBookFromList,
}) => {
  const [listBooks, setListBooks] = useState<{ [key: string]: Book[] }>({});
  const [addingToListId, setAddingToListId] = useState<string | null>(null);

  useEffect(() => {
    const fetchListBooks = async () => {
      for (const list of lists) {
        const { data } = await supabase
          .from("list_books")
          .select("book_id, position")
          .eq("list_id", list.id)
          .order("position", { ascending: true });

        if (data) {
          const booksInList = data
            .map((lb) => books.find((b) => b.id === lb.book_id))
            .filter((b): b is Book => b !== undefined);
          setListBooks((prev) => ({ ...prev, [list.id]: booksInList }));
        }
      }
    };

    if (lists.length > 0) {
      fetchListBooks();
    }
  }, [lists, books]);

  return (
    <div className="lists-view">
      <div className="lists-header">
        <h2 className="lists-title">📚 Reading Lists</h2>
        <button onClick={onAddList} className="btn-add-list">
          <Plus size={20} /> Create List
        </button>
      </div>

      {lists.length === 0 ? (
        <div className="empty-state">
          <h3 className="empty-state-title">No Reading Lists Yet</h3>
          <p className="empty-state-text">
            Create custom lists to organize your books - reading next,
            favorites, or any collection you want!
          </p>
        </div>
      ) : (
        <div className="lists-grid">
          {lists.map((list) => {
            const booksInList = listBooks[list.id] || [];
            return (
              <div key={list.id} className="list-card">
                <div className="list-card-header">
                  <h3 className="list-name">{list.name}</h3>
                  <div className="list-actions-header">
                    <button
                      onClick={() => onEditList(list)}
                      className="btn-edit-list-small"
                      title="Edit list"
                    >
                      Edit
                    </button>
                    <button
                      onClick={() => onDeleteList(list.id)}
                      className="btn-delete-list-small"
                      title="Delete list"
                    >
                      Delete
                    </button>
                  </div>
                </div>

                {list.description && (
                  <p className="list-description">{list.description}</p>
                )}

                <div className="list-meta">
                  <span className="list-count">
                    {booksInList.length} book
                    {booksInList.length !== 1 ? "s" : ""}
                  </span>
                  {list.is_public && (
                    <span className="list-badge-public">Public</span>
                  )}
                </div>

                <div className="list-books-preview">
                  {booksInList.length === 0 ? (
                    <p className="list-empty">No books in this list yet</p>
                  ) : (
                    booksInList.slice(0, 3).map((book) => (
                      <div key={book.id} className="list-book-mini">
                        {book.cover_url && (
                          <img
                            src={book.cover_url}
                            alt={book.title}
                            className="list-book-cover-mini"
                          />
                        )}
                        <div className="list-book-info-mini">
                          <div className="list-book-title-mini">
                            {book.title}
                          </div>
                          <div className="list-book-author-mini">
                            {book.author}
                          </div>
                        </div>
                        <button
                          onClick={() => onRemoveBookFromList(list.id, book.id)}
                          className="btn-remove-from-list"
                          title="Remove from list"
                        >
                          ×
                        </button>
                      </div>
                    ))
                  )}
                  {booksInList.length > 3 && (
                    <div className="list-more">
                      +{booksInList.length - 3} more
                    </div>
                  )}
                </div>

                <button
                  onClick={() =>
                    setAddingToListId(
                      addingToListId === list.id ? null : list.id
                    )
                  }
                  className="btn-add-to-list"
                >
                  <Plus size={16} /> Add Books
                </button>

                {addingToListId === list.id && (
                  <div className="add-books-dropdown">
                    <p className="add-books-label">Select books to add:</p>
                    <div className="add-books-list">
                      {books
                        .filter(
                          (book) => !booksInList.some((b) => b.id === book.id)
                        )
                        .map((book) => (
                          <button
                            key={book.id}
                            onClick={() => {
                              onAddBookToList(list.id, book.id);
                              // Refresh list books after a short delay
                              setTimeout(() => {
                                setAddingToListId(null);
                              }, 500);
                            }}
                            className="add-book-option"
                          >
                            <span className="add-book-title">{book.title}</span>
                            <span className="add-book-author">
                              {book.author}
                            </span>
                          </button>
                        ))}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

// List Modal Component
const ListModal: React.FC<{
  list: ReadingList | null;
  onClose: () => void;
  onSave: (data: Partial<ReadingList>) => void;
}> = ({ list, onClose, onSave }) => {
  const [name, setName] = useState(list?.name || "");
  const [description, setDescription] = useState(list?.description || "");
  const [isPublic, setIsPublic] = useState(list?.is_public || false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (name.trim()) {
      onSave({
        name: name.trim(),
        description: description.trim() || null,
        is_public: isPublic,
      });
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div
        onClick={(e) => e.stopPropagation()}
        className="modal-content list-modal"
      >
        <div className="modal-header">
          <h2 className="modal-title">
            📚 {list ? "EDIT READING LIST" : "CREATE READING LIST"}
          </h2>
          <p className="modal-subtitle">
            {list
              ? "Update your reading list details"
              : "Organize your books into custom collections"}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="list-form">
          <div className="form-section">
            <div className="form-field">
              <label htmlFor="list-name" className="form-label">
                <span className="label-text">List Name</span>
                <span className="label-required">*</span>
              </label>
              <input
                id="list-name"
                type="text"
                className="form-input"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                placeholder="e.g., To Read Next, Favorites, Horus Heresy"
              />
            </div>

            <div className="form-field">
              <label htmlFor="list-description" className="form-label">
                <span className="label-text">Description</span>
              </label>
              <textarea
                id="list-description"
                className="form-textarea"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={3}
                placeholder="What is this list about? (optional)"
              />
            </div>

            <div className="form-field form-field-checkbox">
              <label htmlFor="list-public" className="form-checkbox-label">
                <input
                  id="list-public"
                  type="checkbox"
                  checked={isPublic}
                  onChange={(e) => setIsPublic(e.target.checked)}
                  className="form-checkbox"
                />
                <span>Make this list public (others can view it)</span>
              </label>
            </div>
          </div>

          <div className="modal-actions">
            <button type="button" onClick={onClose} className="btn-cancel">
              Cancel
            </button>
            <button type="submit" className="btn-submit">
              {list ? "💾 Update List" : "✨ Create List"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

// Search Modal Component - Feature #17
const SearchModal: React.FC<{
  books: Book[];
  onClose: () => void;
}> = ({ books, onClose }) => {
  const [searchText, setSearchText] = useState("");
  const [filterStatus, setFilterStatus] = useState<FilterStatus>("all");
  const [filterRating, setFilterRating] = useState<number>(0);
  const [filterSeries, setFilterSeries] = useState("");
  const [filterCategory, setFilterCategory] = useState("");
  const [filterDateFrom, setFilterDateFrom] = useState("");
  const [filterDateTo, setFilterDateTo] = useState("");
  const [filterPagesMin, setFilterPagesMin] = useState("");
  const [filterPagesMax, setFilterPagesMax] = useState("");

  // Get unique series and categories from books
  const uniqueSeries = useMemo(() => {
    const series = new Set<string>();
    books.forEach((book) => {
      if (book.series) series.add(book.series);
    });
    return Array.from(series).sort();
  }, [books]);

  const uniqueCategories = useMemo(() => {
    const categories = new Set<string>();
    books.forEach((book) => {
      if (book.category) {
        categories.add(book.category);
      }
    });
    return Array.from(categories).sort();
  }, [books]);

  // Apply all filters
  const filteredBooks = useMemo(() => {
    return books.filter((book) => {
      // Text search (title, author, notes)
      if (searchText) {
        const search = searchText.toLowerCase();
        const matchesText =
          book.title.toLowerCase().includes(search) ||
          book.author?.toLowerCase().includes(search) ||
          book.notes?.toLowerCase().includes(search);
        if (!matchesText) return false;
      }

      // Status filter
      if (filterStatus !== "all" && book.status !== filterStatus) {
        return false;
      }

      // Rating filter
      if (filterRating > 0) {
        if (!book.rating || book.rating < filterRating) {
          return false;
        }
      }

      // Series filter
      if (filterSeries && book.series !== filterSeries) {
        return false;
      }

      // Category filter
      if (filterCategory) {
        if (book.category !== filterCategory) {
          return false;
        }
      }

      // Date range filter
      if (filterDateFrom && book.date_completed) {
        if (book.date_completed < filterDateFrom) {
          return false;
        }
      }
      if (filterDateTo && book.date_completed) {
        if (book.date_completed > filterDateTo) {
          return false;
        }
      }

      // Page count range filter
      if (filterPagesMin && book.total_pages) {
        if (book.total_pages < parseInt(filterPagesMin)) {
          return false;
        }
      }
      if (filterPagesMax && book.total_pages) {
        if (book.total_pages > parseInt(filterPagesMax)) {
          return false;
        }
      }

      return true;
    });
  }, [
    books,
    searchText,
    filterStatus,
    filterRating,
    filterSeries,
    filterCategory,
    filterDateFrom,
    filterDateTo,
    filterPagesMin,
    filterPagesMax,
  ]);

  const resetFilters = () => {
    setSearchText("");
    setFilterStatus("all");
    setFilterRating(0);
    setFilterSeries("");
    setFilterCategory("");
    setFilterDateFrom("");
    setFilterDateTo("");
    setFilterPagesMin("");
    setFilterPagesMax("");
  };

  const activeFilterCount = [
    searchText,
    filterStatus !== "all",
    filterRating > 0,
    filterSeries,
    filterCategory,
    filterDateFrom,
    filterDateTo,
    filterPagesMin,
    filterPagesMax,
  ].filter(Boolean).length;

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="search-modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>🔍 Advanced Search & Filter</h2>
          <button onClick={onClose} className="btn-close" aria-label="Close">
            ×
          </button>
        </div>

        <div className="search-modal-content">
          <div className="filters-section">
            <div className="filter-header">
              <h3>
                Filters {activeFilterCount > 0 && `(${activeFilterCount})`}
              </h3>
              {activeFilterCount > 0 && (
                <button onClick={resetFilters} className="btn-reset-filters">
                  Reset All
                </button>
              )}
            </div>

            <div className="filters-grid">
              {/* Text Search */}
              <div className="filter-group full-width">
                <label htmlFor="search-text">Search Text</label>
                <input
                  id="search-text"
                  type="text"
                  placeholder="Search title, author, or notes..."
                  value={searchText}
                  onChange={(e) => setSearchText(e.target.value)}
                  className="filter-input"
                  aria-label="Search text"
                />
              </div>

              {/* Status Filter */}
              <div className="filter-group">
                <label htmlFor="filter-status">Status</label>
                <select
                  id="filter-status"
                  value={filterStatus}
                  onChange={(e) =>
                    setFilterStatus(e.target.value as FilterStatus)
                  }
                  className="filter-select"
                  aria-label="Filter by status"
                >
                  <option value="all">All Status</option>
                  <option value="unread">Unread</option>
                  <option value="reading">Reading</option>
                  <option value="completed">Completed</option>
                </select>
              </div>

              {/* Rating Filter */}
              <div className="filter-group">
                <label htmlFor="filter-rating">Minimum Rating</label>
                <select
                  id="filter-rating"
                  value={filterRating}
                  onChange={(e) => setFilterRating(parseInt(e.target.value))}
                  className="filter-select"
                  aria-label="Filter by minimum rating"
                >
                  <option value="0">Any Rating</option>
                  <option value="1">⭐ 1+</option>
                  <option value="2">⭐⭐ 2+</option>
                  <option value="3">⭐⭐⭐ 3+</option>
                  <option value="4">⭐⭐⭐⭐ 4+</option>
                  <option value="5">⭐⭐⭐⭐⭐ 5</option>
                </select>
              </div>

              {/* Series Filter */}
              <div className="filter-group">
                <label htmlFor="filter-series">Series</label>
                <select
                  id="filter-series"
                  value={filterSeries}
                  onChange={(e) => setFilterSeries(e.target.value)}
                  className="filter-select"
                  aria-label="Filter by series"
                >
                  <option value="">All Series</option>
                  {uniqueSeries.map((series) => (
                    <option key={series} value={series}>
                      {series}
                    </option>
                  ))}
                </select>
              </div>

              {/* Category Filter */}
              <div className="filter-group">
                <label htmlFor="filter-category">Category</label>
                <select
                  id="filter-category"
                  value={filterCategory}
                  onChange={(e) => setFilterCategory(e.target.value)}
                  className="filter-select"
                  aria-label="Filter by category"
                >
                  <option value="">All Categories</option>
                  {uniqueCategories.map((category) => (
                    <option key={category} value={category}>
                      {category}
                    </option>
                  ))}
                </select>
              </div>

              {/* Date Range */}
              <div className="filter-group">
                <label htmlFor="filter-date-from">Date Completed From</label>
                <input
                  id="filter-date-from"
                  type="date"
                  value={filterDateFrom}
                  onChange={(e) => setFilterDateFrom(e.target.value)}
                  className="filter-input"
                  aria-label="Filter by date from"
                  title="Start date"
                />
              </div>

              <div className="filter-group">
                <label htmlFor="filter-date-to">Date Completed To</label>
                <input
                  id="filter-date-to"
                  type="date"
                  value={filterDateTo}
                  onChange={(e) => setFilterDateTo(e.target.value)}
                  className="filter-input"
                  aria-label="Filter by date to"
                  title="End date"
                />
              </div>

              {/* Page Count Range */}
              <div className="filter-group">
                <label htmlFor="filter-pages-min">Min Pages</label>
                <input
                  id="filter-pages-min"
                  type="number"
                  placeholder="Min"
                  value={filterPagesMin}
                  onChange={(e) => setFilterPagesMin(e.target.value)}
                  className="filter-input"
                  min="0"
                  aria-label="Minimum page count"
                  title="Minimum pages"
                />
              </div>

              <div className="filter-group">
                <label htmlFor="filter-pages-max">Max Pages</label>
                <input
                  id="filter-pages-max"
                  type="number"
                  placeholder="Max"
                  value={filterPagesMax}
                  onChange={(e) => setFilterPagesMax(e.target.value)}
                  className="filter-input"
                  min="0"
                  aria-label="Maximum page count"
                  title="Maximum pages"
                />
              </div>
            </div>
          </div>

          <div className="results-section">
            <div className="results-header">
              <h3>
                Results: {filteredBooks.length} book
                {filteredBooks.length !== 1 ? "s" : ""}
              </h3>
            </div>

            <div className="search-results-grid">
              {filteredBooks.length === 0 ? (
                <div className="no-results">
                  <p>No books match your search criteria.</p>
                  {activeFilterCount > 0 && (
                    <button onClick={resetFilters} className="btn-reset">
                      Clear Filters
                    </button>
                  )}
                </div>
              ) : (
                filteredBooks.map((book) => (
                  <div key={book.id} className="search-result-card">
                    <div className="result-card-header">
                      <h4 className="result-title">{book.title}</h4>
                      {book.rating && (
                        <div className="result-rating">
                          {"⭐".repeat(book.rating)}
                        </div>
                      )}
                    </div>
                    {book.author && (
                      <p className="result-author">by {book.author}</p>
                    )}
                    {book.series && (
                      <p className="result-series">📚 {book.series}</p>
                    )}
                    <div className="result-meta">
                      <span className={`result-status status-${book.status}`}>
                        {book.status}
                      </span>
                      {book.total_pages && (
                        <span className="result-pages">
                          {book.total_pages}p
                        </span>
                      )}
                      {book.date_completed && (
                        <span className="result-date">
                          {new Date(book.date_completed).toLocaleDateString()}
                        </span>
                      )}
                    </div>
                    {book.category && (
                      <div className="result-categories">
                        <span className="result-category-tag">
                          {book.category}
                        </span>
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

// Quotes Modal Component - Feature #18
const QuotesModal: React.FC<{
  book: Book;
  quotes: Quote[];
  onClose: () => void;
  onSave: (data: Partial<Quote>) => void;
  onDelete: (id: string) => void;
}> = React.memo(({ book, quotes, onClose, onSave, onDelete }) => {
  const [showAddForm, setShowAddForm] = useState(false);
  const [editingQuote, setEditingQuote] = useState<Quote | null>(null);
  const [quoteText, setQuoteText] = useState("");
  const [pageNumber, setPageNumber] = useState("");
  const [tagInput, setTagInput] = useState("");
  const [tags, setTags] = useState<string[]>([]);

  const bookQuotes = quotes.filter((q) => q.book_id === book.id);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    const quoteData: Partial<Quote> = {
      book_id: book.id,
      text: quoteText,
      page_number: pageNumber ? parseInt(pageNumber) : null,
      tags: tags.length > 0 ? tags : null,
    };

    if (editingQuote) {
      onSave({ ...quoteData, id: editingQuote.id });
    } else {
      onSave(quoteData);
    }

    resetForm();
  };

  const resetForm = () => {
    setQuoteText("");
    setPageNumber("");
    setTags([]);
    setTagInput("");
    setShowAddForm(false);
    setEditingQuote(null);
  };

  const handleEdit = (quote: Quote) => {
    setEditingQuote(quote);
    setQuoteText(quote.text);
    setPageNumber(quote.page_number?.toString() || "");
    setTags(quote.tags || []);
    setShowAddForm(true);
  };

  const handleAddTag = () => {
    if (tagInput.trim() && !tags.includes(tagInput.trim())) {
      setTags([...tags, tagInput.trim()]);
      setTagInput("");
    }
  };

  const handleRemoveTag = (tagToRemove: string) => {
    setTags(tags.filter((tag) => tag !== tagToRemove));
  };

  // Get random quote of the day
  const quoteOfTheDay =
    bookQuotes.length > 0
      ? bookQuotes[Math.floor(Math.random() * bookQuotes.length)]
      : null;

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="quotes-modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div>
            <h2 className="modal-title">💬 Quotes from {book.title}</h2>
            <p className="modal-subtitle">Save and organize memorable quotes</p>
          </div>
          <button onClick={onClose} className="btn-close" aria-label="Close">
            ×
          </button>
        </div>

        <div className="quotes-modal-content">
          {/* Quote of the Day */}
          {quoteOfTheDay && !showAddForm && (
            <div className="quote-of-day">
              <div className="quote-of-day-header">✨ Quote of the Day</div>
              <div className="quote-of-day-text">"{quoteOfTheDay.text}"</div>
              {quoteOfTheDay.page_number && (
                <div className="quote-of-day-page">
                  Page {quoteOfTheDay.page_number}
                </div>
              )}
            </div>
          )}

          {/* Add/Edit Quote Form */}
          {showAddForm && (
            <div className="quote-form">
              <h3>{editingQuote ? "Edit Quote" : "Add New Quote"}</h3>
              <form onSubmit={handleSubmit}>
                <div className="form-group">
                  <label htmlFor="quote-text">Quote Text *</label>
                  <textarea
                    id="quote-text"
                    value={quoteText}
                    onChange={(e) => setQuoteText(e.target.value)}
                    placeholder="Enter the quote..."
                    required
                    rows={4}
                    className="quote-textarea"
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="quote-page">Page Number</label>
                  <input
                    id="quote-page"
                    type="number"
                    value={pageNumber}
                    onChange={(e) => setPageNumber(e.target.value)}
                    placeholder="Optional"
                    className="quote-input"
                    min="1"
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="quote-tag">Tags</label>
                  <div className="tag-input-container">
                    <input
                      id="quote-tag"
                      type="text"
                      value={tagInput}
                      onChange={(e) => setTagInput(e.target.value)}
                      onKeyPress={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          handleAddTag();
                        }
                      }}
                      placeholder="Add tags (e.g., inspiring, funny)"
                      className="quote-input"
                    />
                    <button
                      type="button"
                      onClick={handleAddTag}
                      className="btn-add-tag"
                    >
                      Add Tag
                    </button>
                  </div>
                  {tags.length > 0 && (
                    <div className="quote-tags">
                      {tags.map((tag) => (
                        <span key={tag} className="quote-tag">
                          {tag}
                          <button
                            type="button"
                            onClick={() => handleRemoveTag(tag)}
                            className="tag-remove"
                          >
                            ×
                          </button>
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                <div className="quote-form-actions">
                  <button
                    type="button"
                    onClick={resetForm}
                    className="btn-cancel"
                  >
                    Cancel
                  </button>
                  <button type="submit" className="btn-primary">
                    {editingQuote ? "Update Quote" : "Add Quote"}
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* Add Quote Button */}
          {!showAddForm && (
            <button
              onClick={() => setShowAddForm(true)}
              className="btn-add-quote"
            >
              <Plus size={18} /> Add New Quote
            </button>
          )}

          {/* Quotes List */}
          <div className="quotes-list">
            {bookQuotes.length === 0 && !showAddForm ? (
              <div className="no-quotes">
                <p>No quotes saved for this book yet.</p>
                <p>Start adding your favorite passages!</p>
              </div>
            ) : (
              bookQuotes.map((quote) => (
                <div key={quote.id} className="quote-card">
                  <div className="quote-card-text">"{quote.text}"</div>
                  {quote.page_number && (
                    <div className="quote-card-page">
                      Page {quote.page_number}
                    </div>
                  )}
                  {quote.tags && quote.tags.length > 0 && (
                    <div className="quote-card-tags">
                      {quote.tags.map((tag) => (
                        <span key={tag} className="quote-card-tag">
                          {tag}
                        </span>
                      ))}
                    </div>
                  )}
                  <div className="quote-card-actions">
                    <button
                      onClick={() => handleEdit(quote)}
                      className="btn-edit-quote"
                    >
                      Edit
                    </button>
                    <button
                      onClick={() => {
                        if (
                          confirm("Are you sure you want to delete this quote?")
                        ) {
                          onDelete(quote.id);
                        }
                      }}
                      className="btn-delete-quote"
                    >
                      Delete
                    </button>
                  </div>
                  <div className="quote-card-date">
                    {new Date(quote.created_at).toLocaleDateString()}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
});

// Bookmarks Modal Component - Feature #20
const BookmarksModal: React.FC<{
  book: Book;
  bookmarks: Bookmark[];
  onClose: () => void;
  onSave: (data: Partial<Bookmark>) => void;
  onDelete: (id: string) => void;
}> = React.memo(({ book, bookmarks, onClose, onSave, onDelete }) => {
  const [showAddForm, setShowAddForm] = useState(false);
  const [editingBookmark, setEditingBookmark] = useState<Bookmark | null>(null);
  const [pageNumber, setPageNumber] = useState("");
  const [chapter, setChapter] = useState("");
  const [note, setNote] = useState("");
  const [isCurrent, setIsCurrent] = useState(false);

  const bookBookmarks = bookmarks.filter((b) => b.book_id === book.id);
  const currentBookmark = bookBookmarks.find((b) => b.is_current);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    const bookmarkData: Partial<Bookmark> = {
      book_id: book.id,
      page_number: pageNumber ? parseInt(pageNumber) : null,
      chapter: chapter || null,
      note: note || null,
      is_current: isCurrent,
    };

    if (editingBookmark) {
      onSave({ ...bookmarkData, id: editingBookmark.id });
    } else {
      onSave(bookmarkData);
    }

    resetForm();
  };

  const resetForm = () => {
    setPageNumber("");
    setChapter("");
    setNote("");
    setIsCurrent(false);
    setShowAddForm(false);
    setEditingBookmark(null);
  };

  const handleEdit = (bookmark: Bookmark) => {
    setEditingBookmark(bookmark);
    setPageNumber(bookmark.page_number?.toString() || "");
    setChapter(bookmark.chapter || "");
    setNote(bookmark.note || "");
    setIsCurrent(bookmark.is_current);
    setShowAddForm(true);
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="bookmarks-modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div>
            <h2 className="modal-title">🔖 Bookmarks for {book.title}</h2>
            <p className="modal-subtitle">Track your reading progress</p>
          </div>
          <button onClick={onClose} className="btn-close" aria-label="Close">
            ×
          </button>
        </div>

        <div className="bookmarks-modal-content">
          {/* Current Reading Position */}
          {currentBookmark && !showAddForm && (
            <div className="current-bookmark">
              <div className="current-bookmark-header">📍 Current Position</div>
              <div className="current-bookmark-content">
                {currentBookmark.page_number && (
                  <div className="current-bookmark-page">
                    Page {currentBookmark.page_number}
                    {book.total_pages &&
                      ` of ${book.total_pages} (${Math.round(
                        (currentBookmark.page_number / book.total_pages) * 100
                      )}%)`}
                  </div>
                )}
                {currentBookmark.chapter && (
                  <div className="current-bookmark-chapter">
                    {currentBookmark.chapter}
                  </div>
                )}
                {currentBookmark.note && (
                  <div className="current-bookmark-note">
                    {currentBookmark.note}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Add/Edit Bookmark Form */}
          {showAddForm && (
            <div className="bookmark-form">
              <h3>{editingBookmark ? "Edit Bookmark" : "Add New Bookmark"}</h3>
              <form onSubmit={handleSubmit}>
                <div className="form-group">
                  <label htmlFor="bookmark-page">Page Number</label>
                  <input
                    id="bookmark-page"
                    type="number"
                    value={pageNumber}
                    onChange={(e) => setPageNumber(e.target.value)}
                    placeholder="Which page are you on?"
                    className="bookmark-input"
                    min="1"
                    max={book.total_pages || undefined}
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="bookmark-chapter">Chapter / Section</label>
                  <input
                    id="bookmark-chapter"
                    type="text"
                    value={chapter}
                    onChange={(e) => setChapter(e.target.value)}
                    placeholder="e.g., Chapter 5: The Siege of Terra"
                    className="bookmark-input"
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="bookmark-note">Note</label>
                  <textarea
                    id="bookmark-note"
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder="Add a note about where you left off or what's happening..."
                    rows={3}
                    className="bookmark-textarea"
                  />
                </div>

                <div className="form-group">
                  <label className="checkbox-label">
                    <input
                      type="checkbox"
                      checked={isCurrent}
                      onChange={(e) => setIsCurrent(e.target.checked)}
                    />
                    <span>Mark as current reading position</span>
                  </label>
                </div>

                <div className="bookmark-form-actions">
                  <button
                    type="button"
                    onClick={resetForm}
                    className="btn-cancel"
                  >
                    Cancel
                  </button>
                  <button type="submit" className="btn-primary">
                    {editingBookmark ? "Update Bookmark" : "Add Bookmark"}
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* Add Bookmark Button */}
          {!showAddForm && (
            <button
              onClick={() => setShowAddForm(true)}
              className="btn-add-bookmark"
            >
              <Plus size={18} /> Add Bookmark
            </button>
          )}

          {/* Bookmarks List */}
          <div className="bookmarks-list">
            {bookBookmarks.length === 0 && !showAddForm ? (
              <div className="no-bookmarks">
                <p>No bookmarks saved for this book yet.</p>
                <p>Add bookmarks to track your progress!</p>
              </div>
            ) : (
              bookBookmarks.map((bookmark) => (
                <div
                  key={bookmark.id}
                  className={`bookmark-card ${
                    bookmark.is_current ? "current" : ""
                  }`}
                >
                  {bookmark.is_current && (
                    <div className="bookmark-current-badge">Current</div>
                  )}
                  <div className="bookmark-card-header">
                    {bookmark.page_number && (
                      <div className="bookmark-card-page">
                        📄 Page {bookmark.page_number}
                        {book.total_pages &&
                          ` (${Math.round(
                            (bookmark.page_number / book.total_pages) * 100
                          )}%)`}
                      </div>
                    )}
                    {bookmark.chapter && (
                      <div className="bookmark-card-chapter">
                        {bookmark.chapter}
                      </div>
                    )}
                  </div>
                  {bookmark.note && (
                    <div className="bookmark-card-note">{bookmark.note}</div>
                  )}
                  <div className="bookmark-card-footer">
                    <div className="bookmark-card-date">
                      {new Date(bookmark.created_at).toLocaleDateString()}
                    </div>
                    <div className="bookmark-card-actions">
                      <button
                        onClick={() => handleEdit(bookmark)}
                        className="btn-edit-bookmark"
                      >
                        Edit
                      </button>
                      <button
                        onClick={() => {
                          if (
                            confirm(
                              "Are you sure you want to delete this bookmark?"
                            )
                          ) {
                            onDelete(bookmark.id);
                          }
                        }}
                        className="btn-delete-bookmark"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
});

// Character Modal Component
const CharacterModal: React.FC<{
  character: Character | null;
  books: Book[];
  onClose: () => void;
  onSave: (data: Partial<Character>) => void;
}> = React.memo(({ character, books, onClose, onSave }) => {
  const [name, setName] = useState(character?.name || "");
  const [faction, setFaction] = useState(character?.faction || "");
  const [description, setDescription] = useState(character?.description || "");
  const [imageUrl, setImageUrl] = useState(character?.image_url || "");
  const [firstAppearanceBookId, setFirstAppearanceBookId] = useState(
    character?.first_appearance_book_id || ""
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    console.log("Character form submitted", {
      name,
      faction,
      description,
      imageUrl,
      firstAppearanceBookId,
    });
    if (name.trim()) {
      onSave({
        name: name.trim(),
        faction: faction.trim() || null,
        description: description.trim() || null,
        image_url: imageUrl.trim() || null,
        first_appearance_book_id: firstAppearanceBookId || null,
      });
    } else {
      console.log("Name is empty, not saving");
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div
        onClick={(e) => e.stopPropagation()}
        className="modal-content character-modal"
      >
        <div className="modal-header">
          <h2 className="modal-title">
            👥 {character ? "EDIT CHARACTER" : "ADD CHARACTER"}
          </h2>
          <p className="modal-subtitle">
            {character
              ? "Update character profile and details"
              : "Create a new character profile for your collection"}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="character-form">
          <div className="form-section">
            <div className="form-field">
              <label htmlFor="character-name" className="form-label">
                <span className="label-text">Character Name</span>
                <span className="label-required">*</span>
              </label>
              <input
                id="character-name"
                type="text"
                className="form-input"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                placeholder="e.g., Roboute Guilliman"
              />
            </div>

            <div className="form-field">
              <label htmlFor="character-faction" className="form-label">
                <span className="label-text">Faction / Allegiance</span>
              </label>
              <input
                id="character-faction"
                type="text"
                className="form-input"
                value={faction}
                onChange={(e) => setFaction(e.target.value)}
                placeholder="e.g., Ultramarines, Imperium, Chaos"
              />
            </div>
          </div>

          <div className="form-section">
            <div className="form-field">
              <label htmlFor="character-description" className="form-label">
                <span className="label-text">Description</span>
              </label>
              <textarea
                id="character-description"
                className="form-textarea"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={4}
                placeholder="Character background, role, notable traits, and story significance..."
              />
            </div>
          </div>

          <div className="form-section">
            <div className="form-field">
              <label htmlFor="character-image" className="form-label">
                <span className="label-text">Image URL</span>
              </label>
              <input
                id="character-image"
                type="url"
                className="form-input"
                value={imageUrl}
                onChange={(e) => setImageUrl(e.target.value)}
                placeholder="https://example.com/character-image.jpg"
              />
              {imageUrl && (
                <div className="image-preview">
                  <img
                    src={imageUrl}
                    alt="Preview"
                    onError={(e) => {
                      (e.target as HTMLImageElement).style.display = "none";
                    }}
                  />
                </div>
              )}
            </div>

            <div className="form-field">
              <label htmlFor="first-appearance" className="form-label">
                <span className="label-text">First Appearance</span>
              </label>
              <select
                id="first-appearance"
                className="form-select"
                value={firstAppearanceBookId}
                onChange={(e) => setFirstAppearanceBookId(e.target.value)}
              >
                <option value="">Select a book...</option>
                {books.map((book) => (
                  <option key={book.id} value={book.id}>
                    {book.title} {book.author ? `- ${book.author}` : ""}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="modal-actions">
            <button type="button" onClick={onClose} className="btn-cancel">
              Cancel
            </button>
            <button type="submit" className="btn-submit">
              {character ? "💾 Update Character" : "✨ Add Character"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
});

// Edit Book Modal Component
const EditBookModal: React.FC<{
  book: Book;
  onClose: () => void;
  onEdit: (id: string, data: any) => void;
}> = React.memo(({ book, onClose, onEdit }) => {
  const [formData, setFormData] = useState({
    title: book.title,
    author: book.author,
    series: book.series || "",
    series_number: book.series_number || "",
    category: book.category || "",
    timeline: book.timeline || "",
    characters: (book.characters || []).join(", "),
    status: book.status as "unread" | "reading" | "completed",
    notes: book.notes || "",
    total_pages: book.total_pages?.toString() || "",
    pages_read: book.pages_read || 0,
    cover_url: book.cover_url || "",
    rating: book.rating || 0,
    date_started: book.date_started?.split("T")[0] || "",
    date_completed: book.date_completed?.split("T")[0] || "",
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onEdit(book.id, {
      title: formData.title,
      author: formData.author,
      series: formData.series || null,
      series_number: formData.series_number || null,
      category: formData.category || null,
      timeline: formData.timeline || null,
      characters: formData.characters
        ? formData.characters
            .split(",")
            .map((c) => c.trim())
            .filter(Boolean)
        : [],
      status: formData.status,
      notes: formData.notes || null,
      total_pages: formData.total_pages ? parseInt(formData.total_pages) : null,
      pages_read: formData.pages_read,
      cover_url: formData.cover_url || null,
      rating: formData.rating,
      date_started: formData.date_started || null,
      date_completed: formData.date_completed || null,
    });
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      {" "}
      <div onClick={(e) => e.stopPropagation()} className="modal-content">
        <h2 className="modal-title">EDIT BOOK</h2>

        <form onSubmit={handleSubmit}>
          <div className="form-fields">
            <input
              type="text"
              placeholder="Book Title *"
              required
              value={formData.title}
              onChange={(e) =>
                setFormData({ ...formData, title: e.target.value })
              }
              className="form-input"
            />

            <input
              type="text"
              placeholder="Author *"
              required
              value={formData.author}
              onChange={(e) =>
                setFormData({ ...formData, author: e.target.value })
              }
              className="form-input"
            />

            <input
              type="url"
              placeholder="Cover Image URL"
              value={formData.cover_url}
              onChange={(e) =>
                setFormData({ ...formData, cover_url: e.target.value })
              }
              className="form-input"
            />

            <input
              type="text"
              placeholder="Series"
              value={formData.series}
              onChange={(e) =>
                setFormData({ ...formData, series: e.target.value })
              }
              className="form-input"
            />

            <input
              type="text"
              placeholder="Series Number"
              value={formData.series_number}
              onChange={(e) =>
                setFormData({ ...formData, series_number: e.target.value })
              }
              className="form-input"
            />

            <input
              type="text"
              placeholder="Category"
              value={formData.category}
              onChange={(e) =>
                setFormData({ ...formData, category: e.target.value })
              }
              className="form-input"
            />

            <input
              type="text"
              placeholder="Timeline"
              value={formData.timeline}
              onChange={(e) =>
                setFormData({ ...formData, timeline: e.target.value })
              }
              className="form-input"
            />

            <input
              type="text"
              placeholder="Characters (comma separated)"
              value={formData.characters}
              onChange={(e) =>
                setFormData({ ...formData, characters: e.target.value })
              }
              className="form-input"
            />

            <div className="form-row-equal">
              <input
                type="number"
                placeholder="Total Pages"
                value={formData.total_pages}
                onChange={(e) =>
                  setFormData({ ...formData, total_pages: e.target.value })
                }
                className="form-input"
              />
              <input
                type="number"
                placeholder="Pages Read"
                value={formData.pages_read}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    pages_read: parseInt(e.target.value) || 0,
                  })
                }
                className="form-input"
              />
            </div>

            <div className="form-row-equal">
              <input
                type="number"
                min="0"
                max="5"
                placeholder="Rating"
                value={formData.rating}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    rating: parseInt(e.target.value) || 0,
                  })
                }
                className="form-input"
              />
              <select
                value={formData.status}
                onChange={(e) =>
                  setFormData({ ...formData, status: e.target.value as any })
                }
                className="form-select"
                aria-label="Book status"
                title="Select book status"
              >
                <option value="unread">Unread</option>
                <option value="reading">Reading</option>
                <option value="completed">Completed</option>
                <option value="unread">Unread</option>
                <option value="reading">Reading</option>
                <option value="completed">Completed</option>
              </select>
            </div>

            <div className="form-row-equal">
              <input
                type="date"
                placeholder="Date Started"
                value={formData.date_started}
                onChange={(e) =>
                  setFormData({ ...formData, date_started: e.target.value })
                }
                className="form-input"
              />
              <input
                type="date"
                placeholder="Date Completed"
                value={formData.date_completed}
                onChange={(e) =>
                  setFormData({ ...formData, date_completed: e.target.value })
                }
                className="form-input"
              />
            </div>

            <div className="form-field-with-hint">
              <textarea
                placeholder="Notes (supports **bold**, *italic*, `code`, - lists)"
                value={formData.notes}
                onChange={(e) =>
                  setFormData({ ...formData, notes: e.target.value })
                }
                rows={4}
                className="form-textarea"
              />
              <div className="markdown-hint">
                Markdown supported: **bold**, *italic*, `code`, - lists
              </div>
            </div>

            <div className="form-actions">
              <button type="submit" className="btn-submit">
                Save Changes
              </button>
              <button type="button" onClick={onClose} className="btn-cancel">
                Cancel
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
});

// Add Book Modal Component
const AddBookModal: React.FC<{
  onClose: () => void;
  onAdd: (book: any) => void;
}> = React.memo(({ onClose, onAdd }) => {
  const [formData, setFormData] = useState({
    title: "",
    author: "",
    series: "",
    series_number: "",
    category: "",
    timeline: "",
    characters: "",
    status: "unread" as "unread" | "reading" | "completed",
    notes: "",
    total_pages: "",
    pages_read: 0,
    cover_url: "",
  });
  const [isbn, setIsbn] = useState("");
  const [loading, setLoading] = useState(false);
  const [lookupError, setLookupError] = useState("");

  const lookupISBN = async () => {
    if (!isbn.trim()) {
      setLookupError("Please enter an ISBN or ASIN");
      return;
    }

    setLoading(true);
    setLookupError("");

    try {
      // Clean identifier (remove dashes and spaces)
      const cleanIdentifier = isbn.replace(/[-\s]/g, "");

      // Determine if it's an ASIN (Amazon) or ISBN
      const isASIN = /^B[\dA-Z]{9}$/.test(cleanIdentifier);

      let bookData = null;
      let source = "";

      // Try Google Books API first (works for ISBN)
      if (!isASIN) {
        try {
          const googleResponse = await fetch(
            `https://www.googleapis.com/books/v1/volumes?q=isbn:${cleanIdentifier}`
          );
          const googleData = await googleResponse.json();

          if (googleData.items && googleData.items.length > 0) {
            const book = googleData.items[0].volumeInfo;
            bookData = {
              title: book.title || "",
              author: book.authors ? book.authors.join(", ") : "",
              category: book.categories ? book.categories[0] : "",
              notes: book.description || "",
              total_pages: book.pageCount?.toString() || "",
              cover_url:
                book.imageLinks?.thumbnail?.replace("http://", "https://") ||
                "",
            };
            source = "Google Books";
          }
        } catch (err) {
          console.log("Google Books lookup failed, trying Open Library...");
        }
      }

      // Try Open Library API as fallback (works for both ISBN and sometimes ASIN)
      if (!bookData) {
        try {
          const olResponse = await fetch(
            `https://openlibrary.org/api/books?bibkeys=ISBN:${cleanIdentifier}&format=json&jscmd=data`
          );
          const olData = await olResponse.json();
          const bookKey = `ISBN:${cleanIdentifier}`;

          if (olData[bookKey]) {
            const book = olData[bookKey];
            bookData = {
              title: book.title || "",
              author: book.authors
                ? book.authors.map((a: any) => a.name).join(", ")
                : "",
              category: book.subjects ? book.subjects[0]?.name : "",
              notes: book.notes || "",
              total_pages: book.number_of_pages?.toString() || "",
              cover_url:
                book.cover?.large ||
                book.cover?.medium ||
                book.cover?.small ||
                "",
            };
            source = "Open Library";
          }
        } catch (err) {
          console.log("Open Library lookup failed");
        }
      }

      // If we found data, auto-fill the form
      if (bookData) {
        setFormData({
          title: bookData.title,
          author: bookData.author,
          series: "",
          series_number: "",
          category: bookData.category,
          timeline: "",
          characters: "",
          status: "unread",
          notes: bookData.notes,
          total_pages: bookData.total_pages,
          pages_read: 0,
          cover_url: bookData.cover_url,
        });

        setLookupError("");
        // Show success message with source
        console.log(`✅ Book found via ${source}`);
      } else {
        if (isASIN) {
          setLookupError(
            "⚠️ ASIN lookup not fully supported. Try searching by ISBN or enter details manually."
          );
        } else {
          setLookupError(
            "📚 Book not found in databases. This ISBN might be region-specific or from a smaller publisher. Try entering details manually."
          );
        }
      }
    } catch (error) {
      console.error("Error looking up book:", error);
      setLookupError(
        "❌ Lookup failed. Please check your connection or enter details manually."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onAdd({
      title: formData.title,
      author: formData.author,
      series: formData.series || null,
      series_number: formData.series_number || null,
      category: formData.category || null,
      timeline: formData.timeline || null,
      characters: formData.characters
        ? formData.characters
            .split(",")
            .map((c) => c.trim())
            .filter(Boolean)
        : [],
      status: formData.status,
      notes: formData.notes || null,
      total_pages: formData.total_pages ? parseInt(formData.total_pages) : null,
      pages_read: formData.pages_read,
      cover_url: formData.cover_url || null,
      rating: null,
      date_started: null,
      date_completed: null,
    });
    onClose();
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div onClick={(e) => e.stopPropagation()} className="modal-content">
        <h2 className="modal-title">ADD NEW BOOK</h2>

        <form onSubmit={handleSubmit}>
          <div className="form-fields">
            {/* ISBN Lookup Section */}
            <div className="isbn-lookup-section">
              <h3 className="isbn-lookup-title">📚 Quick Add by ISBN/ASIN</h3>
              <div className="isbn-lookup-container">
                <input
                  type="text"
                  placeholder="Enter ISBN or ASIN (e.g., 9781849707195 or B082DBBM3C)"
                  value={isbn}
                  onChange={(e) => setIsbn(e.target.value)}
                  className="form-input isbn-input"
                  disabled={loading}
                />
                <button
                  type="button"
                  onClick={lookupISBN}
                  disabled={loading || !isbn.trim()}
                  className="btn-isbn-lookup"
                >
                  {loading ? "Looking up..." : "🔍 Lookup"}
                </button>
              </div>
              {lookupError && <div className="isbn-error">{lookupError}</div>}
              <div className="isbn-hint">
                Enter an ISBN or ASIN to auto-fill book details from multiple
                sources (Google Books, Open Library)
              </div>
            </div>

            <div className="form-divider">
              <span>Or enter manually</span>
            </div>

            <input
              type="text"
              placeholder="Book Title *"
              required
              value={formData.title}
              onChange={(e) =>
                setFormData({ ...formData, title: e.target.value })
              }
              className="form-input"
            />

            <input
              type="text"
              placeholder="Author *"
              required
              value={formData.author}
              onChange={(e) =>
                setFormData({ ...formData, author: e.target.value })
              }
              className="form-input"
            />

            <input
              type="url"
              placeholder="Cover Image URL"
              value={formData.cover_url}
              onChange={(e) =>
                setFormData({ ...formData, cover_url: e.target.value })
              }
              className="form-input"
            />

            <div className="form-row-2col">
              <input
                type="text"
                placeholder="Series"
                value={formData.series}
                onChange={(e) =>
                  setFormData({ ...formData, series: e.target.value })
                }
                className="form-input"
              />
              <input
                type="text"
                placeholder="Book #"
                value={formData.series_number}
                onChange={(e) =>
                  setFormData({ ...formData, series_number: e.target.value })
                }
                className="form-input"
              />
            </div>

            <input
              type="text"
              placeholder="Category (e.g., Horus Heresy, Space Marines)"
              value={formData.category}
              onChange={(e) =>
                setFormData({ ...formData, category: e.target.value })
              }
              className="form-input"
            />

            <input
              type="text"
              placeholder="Timeline (e.g., M41, Great Crusade)"
              value={formData.timeline}
              onChange={(e) =>
                setFormData({ ...formData, timeline: e.target.value })
              }
              className="form-input"
            />

            <input
              type="text"
              placeholder="Characters (comma separated)"
              value={formData.characters}
              onChange={(e) =>
                setFormData({ ...formData, characters: e.target.value })
              }
              className="form-input"
            />

            <div className="form-row-equal">
              <input
                type="number"
                placeholder="Total Pages"
                value={formData.total_pages}
                onChange={(e) =>
                  setFormData({ ...formData, total_pages: e.target.value })
                }
                className="form-input"
              />
              <select
                value={formData.status}
                onChange={(e) =>
                  setFormData({ ...formData, status: e.target.value as any })
                }
                className="form-select"
                aria-label="Book status"
              >
                <option value="unread">Unread</option>
                <option value="reading">Reading</option>
                <option value="completed">Completed</option>
              </select>
            </div>

            <div className="form-field-with-hint">
              <textarea
                placeholder="Notes (supports **bold**, *italic*, `code`, - lists)"
                value={formData.notes}
                onChange={(e) =>
                  setFormData({ ...formData, notes: e.target.value })
                }
                rows={4}
                className="form-textarea"
              />
              <div className="markdown-hint">
                Markdown supported: **bold**, *italic*, `code`, - lists
              </div>
            </div>

            <div className="form-actions">
              <button type="submit" className="btn-submit">
                Add Book
              </button>
              <button type="button" onClick={onClose} className="btn-cancel">
                Cancel
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
});

// Recommendations View Component
const RecommendationsView: React.FC<{
  books: Book[];
}> = React.memo(({ books }) => {
  const recommendations = useMemo(() => {
    const unreadBooks = books.filter((b) => b.status !== "completed");
    const completedBooks = books.filter((b) => b.status === "completed");

    // Continue Series: Books in series where user has read at least one
    const continueSeries = unreadBooks
      .filter((book) => {
        if (!book.series) return false;
        return completedBooks.some((cb) => cb.series === book.series);
      })
      .slice(0, 6);

    // More by Favorite Authors: Unread books by authors with high average ratings
    const authorRatings = new Map<string, { total: number; count: number }>();
    completedBooks.forEach((book) => {
      if (book.rating && book.author) {
        const current = authorRatings.get(book.author) || {
          total: 0,
          count: 0,
        };
        authorRatings.set(book.author, {
          total: current.total + book.rating,
          count: current.count + 1,
        });
      }
    });

    const topAuthors = Array.from(authorRatings.entries())
      .map(([author, stats]) => ({
        author,
        avgRating: stats.total / stats.count,
      }))
      .filter((a) => a.avgRating >= 4)
      .sort((a, b) => b.avgRating - a.avgRating)
      .slice(0, 3)
      .map((a) => a.author);

    const moreByFavorites = unreadBooks
      .filter((book) => topAuthors.includes(book.author))
      .slice(0, 6);

    // Popular in Categories: Unread books in user's most-read categories
    const categoryCount = new Map<string, number>();
    completedBooks.forEach((book) => {
      if (book.category) {
        categoryCount.set(
          book.category,
          (categoryCount.get(book.category) || 0) + 1
        );
      }
    });

    const topCategories = Array.from(categoryCount.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3)
      .map((c) => c[0]);

    const popularInCategories = unreadBooks
      .filter((book) => book.category && topCategories.includes(book.category))
      .slice(0, 6);

    // Highly Rated Unread: Books with high ratings that user hasn't read
    const highlyRatedUnread = unreadBooks
      .filter((book) => book.rating && book.rating >= 4)
      .sort((a, b) => (b.rating || 0) - (a.rating || 0))
      .slice(0, 6);

    return {
      continueSeries,
      moreByFavorites,
      popularInCategories,
      highlyRatedUnread,
    };
  }, [books]);

  const renderBookCard = (book: Book, reason: string) => (
    <div key={book.id} className="recommendation-card">
      {book.cover_url && (
        <img
          src={book.cover_url}
          alt={book.title}
          className="recommendation-cover"
        />
      )}
      <div className="recommendation-content">
        <h3 className="recommendation-title">{book.title}</h3>
        <p className="recommendation-author">{book.author}</p>
        {book.series && <p className="recommendation-series">{book.series}</p>}
        <p className="recommendation-reason">{reason}</p>
        {book.rating && (
          <div className="recommendation-rating">
            {Array.from({ length: 5 }).map((_, i) => (
              <Star
                key={i}
                size={14}
                fill={i < (book.rating || 0) ? "#ffd700" : "none"}
                stroke={i < (book.rating || 0) ? "#ffd700" : "#666"}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );

  return (
    <div className="recommendations-view">
      <div className="recommendations-header">
        <h2 className="recommendations-title">💡 Recommendations for You</h2>
        <p className="recommendations-subtitle">
          Personalized suggestions based on your collection
        </p>
      </div>

      {recommendations.continueSeries.length > 0 && (
        <div className="recommendation-section">
          <h3 className="section-title">📚 Continue Your Series</h3>
          <div className="recommendations-grid">
            {recommendations.continueSeries.map((book) =>
              renderBookCard(book, `Next in ${book.series}`)
            )}
          </div>
        </div>
      )}

      {recommendations.moreByFavorites.length > 0 && (
        <div className="recommendation-section">
          <h3 className="section-title">✨ More by Your Favorite Authors</h3>
          <div className="recommendations-grid">
            {recommendations.moreByFavorites.map((book) =>
              renderBookCard(book, `By ${book.author}`)
            )}
          </div>
        </div>
      )}

      {recommendations.popularInCategories.length > 0 && (
        <div className="recommendation-section">
          <h3 className="section-title">🔥 Popular in Your Categories</h3>
          <div className="recommendations-grid">
            {recommendations.popularInCategories.map((book) =>
              renderBookCard(book, book.category || "")
            )}
          </div>
        </div>
      )}

      {recommendations.highlyRatedUnread.length > 0 && (
        <div className="recommendation-section">
          <h3 className="section-title">⭐ Highly Rated in Your Collection</h3>
          <div className="recommendations-grid">
            {recommendations.highlyRatedUnread.map((book) =>
              renderBookCard(book, `${book.rating} stars`)
            )}
          </div>
        </div>
      )}

      {recommendations.continueSeries.length === 0 &&
        recommendations.moreByFavorites.length === 0 &&
        recommendations.popularInCategories.length === 0 &&
        recommendations.highlyRatedUnread.length === 0 && (
          <div className="empty-recommendations">
            <h3>No Recommendations Yet</h3>
            <p>
              Add more books to your collection and mark some as completed to
              get personalized recommendations!
            </p>
          </div>
        )}
    </div>
  );
});

// Network Visualization Component
const NetworkView: React.FC<{
  books: Book[];
  characters: Character[];
}> = ({ books, characters }) => {
  const [viewMode, setViewMode] = useState<
    "timeline" | "characters" | "factions"
  >("characters");
  const networkContainer = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!networkContainer.current) return;

    // Import vis-network and vis-data dynamically
    Promise.all([import("vis-network"), import("vis-data")]).then(
      ([{ Network }, { DataSet }]) => {
        let nodes: any[] = [];
        let edges: any[] = [];

        if (viewMode === "characters") {
          // Character network: show which characters appear together in books
          const characterMap = new Map<string, Set<string>>();

          characters.forEach((char) => {
            nodes.push({
              id: char.id,
              label: char.name,
              group: char.faction || "Unknown",
              title: `${char.name}${char.faction ? ` (${char.faction})` : ""}`,
              value: books.filter((b) =>
                b.characters?.some(
                  (name) => name.toLowerCase() === char.name.toLowerCase()
                )
              ).length,
            });
            characterMap.set(char.id, new Set());
          });

          // Create edges between characters who appear in the same books
          books.forEach((book) => {
            if (!book.characters || book.characters.length < 2) return;

            const bookChars = characters.filter((char) =>
              book.characters?.some(
                (name) => name.toLowerCase() === char.name.toLowerCase()
              )
            );

            for (let i = 0; i < bookChars.length; i++) {
              for (let j = i + 1; j < bookChars.length; j++) {
                if (
                  !edges.some(
                    (e) =>
                      (e.from === bookChars[i].id &&
                        e.to === bookChars[j].id) ||
                      (e.from === bookChars[j].id && e.to === bookChars[i].id)
                  )
                ) {
                  edges.push({
                    from: bookChars[i].id,
                    to: bookChars[j].id,
                    title: `Appear together in ${book.title}`,
                  });
                }
              }
            }
          });
        } else if (viewMode === "factions") {
          // Faction network: cluster characters by faction
          const factionBooks = new Map<string, Set<string>>();

          characters.forEach((char) => {
            const faction = char.faction || "Unknown";
            nodes.push({
              id: char.id,
              label: char.name,
              group: faction,
              title: `${char.name} (${faction})`,
            });

            if (!factionBooks.has(faction)) {
              factionBooks.set(faction, new Set());
            }

            books.forEach((book) => {
              if (
                book.characters?.some(
                  (name) => name.toLowerCase() === char.name.toLowerCase()
                )
              ) {
                factionBooks.get(faction)?.add(book.id);
              }
            });
          });
        } else if (viewMode === "timeline") {
          // Timeline: show books over time
          books.forEach((book, index) => {
            const date =
              book.date_completed || book.date_started || book.created_at;
            nodes.push({
              id: book.id,
              label: book.title,
              group: book.series || "Standalone",
              title: `${book.title}${book.series ? ` (${book.series})` : ""}`,
              x: date ? new Date(date).getTime() : index * 100,
              y: Math.random() * 300 - 150,
            });
          });

          // Connect books in the same series
          const seriesMap = new Map<string, string[]>();
          books.forEach((book) => {
            if (book.series) {
              if (!seriesMap.has(book.series)) {
                seriesMap.set(book.series, []);
              }
              seriesMap.get(book.series)?.push(book.id);
            }
          });

          seriesMap.forEach((bookIds) => {
            for (let i = 0; i < bookIds.length - 1; i++) {
              edges.push({
                from: bookIds[i],
                to: bookIds[i + 1],
                arrows: "to",
              });
            }
          });
        }

        const data = {
          nodes: new DataSet(nodes),
          edges: new DataSet(edges),
        };

        const options = {
          nodes: {
            shape: "dot",
            scaling: {
              min: 10,
              max: 30,
            },
            font: {
              size: 12,
              face: "Tahoma",
              color: "#ffd700",
            },
            borderWidth: 2,
            borderWidthSelected: 4,
            color: {
              background: "#2a2a2a",
              border: "#ffd700",
              highlight: {
                background: "#3a3a3a",
                border: "#ffed4e",
              },
            },
          },
          edges: {
            width: 2,
            color: { color: "#8b0000", highlight: "#dc143c" },
            smooth: {
              enabled: true,
              type: "continuous",
              roundness: 0.5,
            },
          },
          physics: {
            stabilization: false,
            barnesHut: {
              gravitationalConstant: -20000,
              springConstant: 0.001,
              springLength: 200,
            },
          },
          interaction: {
            hover: true,
            tooltipDelay: 100,
          },
        };

        networkContainer.current!.innerHTML = "";
        new Network(networkContainer.current!, data, options);
      }
    );

    return () => {
      if (networkContainer.current) {
        networkContainer.current.innerHTML = "";
      }
    };
  }, [viewMode, books, characters]);

  return (
    <div className="network-view">
      <div className="network-header">
        <h2 className="network-title">🕸️ Network Visualization</h2>
        <div className="network-tabs">
          <button
            className={`network-tab ${
              viewMode === "characters" ? "active" : ""
            }`}
            onClick={() => setViewMode("characters")}
          >
            Character Connections
          </button>
          <button
            className={`network-tab ${viewMode === "factions" ? "active" : ""}`}
            onClick={() => setViewMode("factions")}
          >
            Faction Clusters
          </button>
          <button
            className={`network-tab ${viewMode === "timeline" ? "active" : ""}`}
            onClick={() => setViewMode("timeline")}
          >
            Timeline
          </button>
        </div>
      </div>

      <div className="network-container" ref={networkContainer}></div>

      <div className="network-legend">
        <div className="legend-item">
          <span className="legend-dot"></span>
          <span>Node size = appearances in books</span>
        </div>
        <div className="legend-item">
          <span className="legend-line"></span>
          <span>Edge = characters appear together</span>
        </div>
      </div>
    </div>
  );
};

// Calendar View Component - Feature #16
const CalendarView: React.FC<{
  books: Book[];
}> = ({ books }) => {
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);

  // Generate calendar data for the past year
  const calendarData = useMemo(() => {
    const today = new Date();
    const yearAgo = new Date(today);
    yearAgo.setFullYear(yearAgo.getFullYear() - 1);

    const activityMap = new Map<string, number>();
    const booksOnDate = new Map<string, Book[]>();

    // Count reading activity per date (books completed on that date)
    books.forEach((book) => {
      if (book.date_completed) {
        const dateKey = book.date_completed.split("T")[0];
        activityMap.set(dateKey, (activityMap.get(dateKey) || 0) + 1);
        if (!booksOnDate.has(dateKey)) {
          booksOnDate.set(dateKey, []);
        }
        booksOnDate.get(dateKey)?.push(book);
      }
    });

    // Generate all dates for the past year
    const days: Array<{
      date: Date;
      dateKey: string;
      count: number;
      books: Book[];
    }> = [];
    const currentDate = new Date(yearAgo);

    while (currentDate <= today) {
      const dateKey = currentDate.toISOString().split("T")[0];
      days.push({
        date: new Date(currentDate),
        dateKey,
        count: activityMap.get(dateKey) || 0,
        books: booksOnDate.get(dateKey) || [],
      });
      currentDate.setDate(currentDate.getDate() + 1);
    }

    return days;
  }, [books]);

  // Get activity level for coloring (0-4)
  const getActivityLevel = (count: number): number => {
    if (count === 0) return 0;
    if (count === 1) return 1;
    if (count === 2) return 2;
    if (count === 3) return 3;
    return 4; // 4 or more
  };

  // Get books for selected date
  const selectedDayData = selectedDate
    ? calendarData.find(
        (day) => day.dateKey === selectedDate.toISOString().split("T")[0]
      )
    : null;

  // Group days by week
  const weeks: (typeof calendarData)[] = [];
  let currentWeek: typeof calendarData = [];

  calendarData.forEach((day, index) => {
    if (index === 0) {
      // Pad first week to start on Sunday
      const dayOfWeek = day.date.getDay();
      for (let i = 0; i < dayOfWeek; i++) {
        currentWeek.push({
          date: new Date(0),
          dateKey: "",
          count: -1,
          books: [],
        });
      }
    }

    currentWeek.push(day);

    if (day.date.getDay() === 6 || index === calendarData.length - 1) {
      // End of week (Saturday) or last day
      while (currentWeek.length < 7) {
        currentWeek.push({
          date: new Date(0),
          dateKey: "",
          count: -1,
          books: [],
        });
      }
      weeks.push(currentWeek);
      currentWeek = [];
    }
  });

  return (
    <div className="calendar-view">
      <div className="calendar-header">
        <h2>📆 Reading Calendar</h2>
        <p className="calendar-subtitle">
          Your reading activity over the past year
        </p>
      </div>

      <div className="calendar-heatmap">
        <div className="calendar-months">
          {Array.from({ length: 12 }, (_, i) => {
            const month = new Date();
            month.setMonth(month.getMonth() - (11 - i));
            return (
              <div key={i} className="month-label">
                {month.toLocaleDateString("en-US", { month: "short" })}
              </div>
            );
          })}
        </div>

        <div className="calendar-grid">
          <div className="weekday-labels">
            <div className="weekday-label">Sun</div>
            <div className="weekday-label">Mon</div>
            <div className="weekday-label">Tue</div>
            <div className="weekday-label">Wed</div>
            <div className="weekday-label">Thu</div>
            <div className="weekday-label">Fri</div>
            <div className="weekday-label">Sat</div>
          </div>

          <div className="calendar-weeks">
            {weeks.map((week, weekIndex) => (
              <div key={weekIndex} className="calendar-week">
                {week.map((day, dayIndex) => {
                  if (day.count === -1) {
                    // Empty cell for padding
                    return (
                      <div key={dayIndex} className="calendar-day empty" />
                    );
                  }

                  const activityLevel = getActivityLevel(day.count);
                  return (
                    <div
                      key={dayIndex}
                      className={`calendar-day level-${activityLevel} ${
                        selectedDate?.toDateString() === day.date.toDateString()
                          ? "selected"
                          : ""
                      }`}
                      title={`${day.date.toLocaleDateString()}: ${
                        day.count
                      } book${day.count !== 1 ? "s" : ""} completed`}
                      onClick={() => setSelectedDate(day.date)}
                    >
                      <span className="day-number">{day.date.getDate()}</span>
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
        </div>

        <div className="calendar-legend">
          <span>Less</span>
          {[0, 1, 2, 3, 4].map((level) => (
            <div key={level} className={`legend-box level-${level}`} />
          ))}
          <span>More</span>
        </div>
      </div>

      {selectedDate && selectedDayData && selectedDayData.books.length > 0 && (
        <div className="calendar-selection">
          <h3>
            Books completed on{" "}
            {selectedDate.toLocaleDateString("en-US", {
              weekday: "long",
              year: "numeric",
              month: "long",
              day: "numeric",
            })}
          </h3>
          <div className="selected-day-books">
            {selectedDayData.books.map((book) => (
              <div key={book.id} className="mini-book-card">
                <div className="mini-book-title">{book.title}</div>
                {book.author && (
                  <div className="mini-book-author">by {book.author}</div>
                )}
                {book.rating && (
                  <div className="mini-book-rating">
                    {"⭐".repeat(book.rating)}
                  </div>
                )}
              </div>
            ))}
          </div>
          <button
            className="btn-close-selection"
            onClick={() => setSelectedDate(null)}
          >
            Close
          </button>
        </div>
      )}

      <div className="calendar-stats">
        <div className="stat-card">
          <div className="stat-value">
            {calendarData.filter((d) => d.count > 0).length}
          </div>
          <div className="stat-label">Active Days</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">
            {books.filter((b) => b.date_completed).length}
          </div>
          <div className="stat-label">Total Completions</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">
            {Math.max(...calendarData.map((d) => d.count), 0)}
          </div>
          <div className="stat-label">Most in One Day</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">
            {(
              (calendarData.filter((d) => d.count > 0).length /
                calendarData.length) *
              100
            ).toFixed(1)}
            %
          </div>
          <div className="stat-label">Active Day %</div>
        </div>
      </div>
    </div>
  );
};

// AI Assistant Modal Component - Feature #22
const AIAssistantModal = React.memo<{
  isOpen: boolean;
  onClose: () => void;
  books: Book[];
  user: User | null;
}>(({ isOpen, onClose, books, user }) => {
  const [activeTab, setActiveTab] = useState<
    "summarize" | "recommend" | "lore" | "analyze"
  >("recommend");
  const [selectedBook, setSelectedBook] = useState<Book | null>(null);
  const [userQuestion, setUserQuestion] = useState("");
  const [aiResponse, setAiResponse] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  if (!isOpen) return null;

  const handleAIRequest = async (type: string, input?: string) => {
    setLoading(true);
    setError("");
    setAiResponse("");

    try {
      // Note: This would connect to Claude API in production
      // For now, we'll provide simulated responses
      await new Promise((resolve) => setTimeout(resolve, 1500));

      let response = "";

      switch (type) {
        case "summarize":
          if (selectedBook) {
            response = `**${selectedBook.title}** by ${selectedBook.author}

**AI Summary:** This book is part of the ${
              selectedBook.category || "Warhammer 40,000"
            } series. ${selectedBook.notes || "No description available yet."}

**Key Themes:** Loyalty, betrayal, warfare, and the grim darkness of the far future.

**Reading Level:** Intermediate to Advanced
**Estimated Reading Time:** ${
              selectedBook.total_pages
                ? Math.ceil((selectedBook.total_pages || 0) / 50)
                : "N/A"
            } hours

**Character Analysis:** The book features complex characters navigating moral ambiguities in a universe of endless war.`;
          }
          break;

        case "recommend":
          const completedBooks = books.filter((b) => b.status === "completed");
          const favoriteAuthors = [
            ...new Set(completedBooks.map((b) => b.author)),
          ];
          response = `**📚 Personalized Recommendations**

Based on your reading history (${
            completedBooks.length
          } books completed), here are AI-curated recommendations:

**1. Continue Your Current Series**
${
  books.find((b) => b.series && b.status !== "completed")
    ? `- Complete "${
        books.find((b) => b.series && b.status !== "completed")?.series
      }" series`
    : "- All series complete! 🎉"
}

**2. Favorite Authors**
You've enjoyed books by: ${favoriteAuthors.slice(0, 3).join(", ")}
Consider exploring their other works in your collection.

**3. Category Recommendations**
${books
  .filter((b) => b.status === "unread")
  .slice(0, 3)
  .map(
    (b, i) => `   ${i + 1}. **${b.title}** - ${b.category || "Warhammer 40K"}`
  )
  .join("\n")}

**4. Reading Pattern**
Your avg completion rate: ${completedBooks.length} books. Keep the momentum!`;
          break;

        case "lore":
          response = `**🛡️ Warhammer 40K Lore Insights**

${input ? `**Your Question:** ${input}` : ""}

**The Grim Darkness of the Far Future:**
In the 41st Millennium, there is only war. The Imperium of Man spans a million worlds, ruled by the immortal God-Emperor from his Golden Throne on Terra.

**Key Factions:**
- **Imperium of Man**: Humanity's last bastion against chaos and xenos threats
- **Chaos**: Corrupting forces of the Warp, led by the four Chaos Gods
- **Xenos**: Alien races including Orks, Eldar, Tau, and Tyranids

**The Horus Heresy:**
The galaxy-spanning civil war that defined the Imperium's dark age, when Warmaster Horus turned traitor.

**Your Collection Insights:**
You have ${books.length} books covering various aspects of this universe. ${
            books.filter((b) => b.series === "Horus Heresy").length > 0
              ? `Including ${
                  books.filter((b) => b.series === "Horus Heresy").length
                } books from the Horus Heresy series!`
              : "Consider exploring the Horus Heresy series for foundational lore."
          }`;
          break;

        case "analyze":
          const readingStats = {
            total: books.length,
            completed: books.filter((b) => b.status === "completed").length,
            reading: books.filter((b) => b.status === "reading").length,
            unread: books.filter((b) => b.status === "unread").length,
            categories: [
              ...new Set(books.map((b) => b.category).filter(Boolean)),
            ],
            avgRating:
              books.filter((b) => b.rating).length > 0
                ? (
                    books.reduce((sum, b) => sum + (b.rating || 0), 0) /
                    books.filter((b) => b.rating).length
                  ).toFixed(1)
                : "N/A",
          };

          response = `**📊 AI-Powered Collection Analysis**

**Collection Overview:**
- Total Books: ${readingStats.total}
- Completed: ${readingStats.completed} (${(
            (readingStats.completed / readingStats.total) *
            100
          ).toFixed(1)}%)
- Currently Reading: ${readingStats.reading}
- Unread: ${readingStats.unread}

**Reading Preferences:**
- Average Rating: ${readingStats.avgRating} ⭐
- Categories Explored: ${readingStats.categories.length}
- Top Categories: ${readingStats.categories.slice(0, 3).join(", ")}

**AI Insights:**
${
  readingStats.completed / readingStats.total > 0.5
    ? "🔥 Excellent completion rate! You're a dedicated reader."
    : "💡 Try setting smaller reading goals to boost completion rate."
}

${
  readingStats.unread > 10
    ? "📚 You have a healthy TBR (To Be Read) pile. Consider focusing on currently owned books."
    : "✅ Your TBR is manageable!"
}

**Recommendation:**
${
  readingStats.reading === 0
    ? "Start one of your unread books today!"
    : `Keep momentum on "${books.find((b) => b.status === "reading")?.title}"`
}`;
          break;
      }

      setAiResponse(response);
    } catch (err) {
      setError("Failed to get AI response. Please try again.");
      console.error("AI request error:", err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      onClick={onClose}
      style={{
        position: "fixed",
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        backgroundColor: "rgba(0, 0, 0, 0.7)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        zIndex: 1000,
        padding: "20px",
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          backgroundColor: "var(--card-bg)",
          borderRadius: "16px",
          width: "100%",
          maxWidth: "900px",
          maxHeight: "90vh",
          overflow: "hidden",
          display: "flex",
          flexDirection: "column",
        }}
      >
        <div
          style={{
            padding: "24px",
            borderBottom: "2px solid rgba(139, 69, 19, 0.3)",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
              <Sparkles size={28} color="#FFD700" />
              <h2
                style={{
                  margin: 0,
                  color: "var(--text-primary)",
                  fontSize: "1.8em",
                }}
              >
                AI Assistant
              </h2>
            </div>
            <button
              onClick={onClose}
              style={{
                background: "none",
                border: "none",
                color: "var(--text-secondary)",
                fontSize: "28px",
                cursor: "pointer",
                padding: "4px 12px",
              }}
            >
              ×
            </button>
          </div>
          <p
            style={{
              margin: "8px 0 0 40px",
              color: "var(--text-secondary)",
              fontSize: "0.9em",
            }}
          >
            Powered by Claude AI - Get insights, recommendations, and lore
            explanations
          </p>
        </div>

        {/* Tabs */}
        <div
          style={{
            display: "flex",
            borderBottom: "1px solid rgba(139, 69, 19, 0.2)",
            backgroundColor: "var(--bg-secondary)",
          }}
        >
          {[
            { id: "recommend", label: "📚 Recommendations", icon: BookIcon },
            { id: "summarize", label: "📝 Summarize", icon: BookOpen },
            { id: "lore", label: "🛡️ Lore Q&A", icon: Lightbulb },
            { id: "analyze", label: "📊 Analyze", icon: BarChart3 },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => {
                setActiveTab(tab.id as any);
                setAiResponse("");
                setError("");
              }}
              style={{
                flex: 1,
                padding: "16px",
                border: "none",
                background:
                  activeTab === tab.id ? "var(--card-bg)" : "transparent",
                color:
                  activeTab === tab.id
                    ? "var(--accent-gold)"
                    : "var(--text-secondary)",
                cursor: "pointer",
                borderBottom:
                  activeTab === tab.id
                    ? "3px solid var(--accent-gold)"
                    : "3px solid transparent",
                fontSize: "0.9em",
                fontWeight: activeTab === tab.id ? "700" : "500",
                transition: "all 0.3s ease",
              }}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Content */}
        <div style={{ padding: "24px", overflowY: "auto", flex: 1 }}>
          {activeTab === "summarize" && (
            <div>
              <label
                style={{
                  display: "block",
                  marginBottom: "12px",
                  color: "var(--text-primary)",
                  fontWeight: "600",
                }}
              >
                Select a book to summarize:
              </label>
              <select
                value={selectedBook?.id || ""}
                onChange={(e) => {
                  const book = books.find((b) => b.id === e.target.value);
                  setSelectedBook(book || null);
                  setAiResponse("");
                }}
                style={{
                  width: "100%",
                  padding: "12px",
                  borderRadius: "8px",
                  border: "2px solid rgba(139, 69, 19, 0.3)",
                  backgroundColor: "var(--bg-secondary)",
                  color: "var(--text-primary)",
                  fontSize: "1em",
                  marginBottom: "16px",
                }}
              >
                <option value="">-- Choose a book --</option>
                {books.map((book) => (
                  <option key={book.id} value={book.id}>
                    {book.title} by {book.author}
                  </option>
                ))}
              </select>
              <button
                onClick={() => handleAIRequest("summarize")}
                disabled={!selectedBook || loading}
                style={{
                  background:
                    selectedBook && !loading
                      ? "linear-gradient(135deg, #8b4513 0%, #d2691e 100%)"
                      : "#666",
                  color: "white",
                  border: "none",
                  padding: "12px 24px",
                  borderRadius: "8px",
                  cursor: selectedBook && !loading ? "pointer" : "not-allowed",
                  fontSize: "1em",
                  fontWeight: "600",
                }}
              >
                {loading ? "Generating..." : "✨ Generate AI Summary"}
              </button>
            </div>
          )}

          {activeTab === "recommend" && (
            <div>
              <p
                style={{ color: "var(--text-secondary)", marginBottom: "16px" }}
              >
                Get personalized book recommendations based on your reading
                history and preferences.
              </p>
              <button
                onClick={() => handleAIRequest("recommend")}
                disabled={loading}
                style={{
                  background: loading
                    ? "#666"
                    : "linear-gradient(135deg, #8b4513 0%, #d2691e 100%)",
                  color: "white",
                  border: "none",
                  padding: "12px 24px",
                  borderRadius: "8px",
                  cursor: loading ? "not-allowed" : "pointer",
                  fontSize: "1em",
                  fontWeight: "600",
                }}
              >
                {loading ? "Analyzing..." : "📚 Get Recommendations"}
              </button>
            </div>
          )}

          {activeTab === "lore" && (
            <div>
              <label
                style={{
                  display: "block",
                  marginBottom: "12px",
                  color: "var(--text-primary)",
                  fontWeight: "600",
                }}
              >
                Ask about Warhammer 40K lore:
              </label>
              <textarea
                value={userQuestion}
                onChange={(e) => setUserQuestion(e.target.value)}
                placeholder="E.g., 'What was the Horus Heresy?', 'Tell me about the Space Marines', etc."
                style={{
                  width: "100%",
                  minHeight: "100px",
                  padding: "12px",
                  borderRadius: "8px",
                  border: "2px solid rgba(139, 69, 19, 0.3)",
                  backgroundColor: "var(--bg-secondary)",
                  color: "var(--text-primary)",
                  fontSize: "1em",
                  marginBottom: "16px",
                  resize: "vertical",
                }}
              />
              <button
                onClick={() => handleAIRequest("lore", userQuestion)}
                disabled={!userQuestion.trim() || loading}
                style={{
                  background:
                    userQuestion.trim() && !loading
                      ? "linear-gradient(135deg, #8b4513 0%, #d2691e 100%)"
                      : "#666",
                  color: "white",
                  border: "none",
                  padding: "12px 24px",
                  borderRadius: "8px",
                  cursor:
                    userQuestion.trim() && !loading ? "pointer" : "not-allowed",
                  fontSize: "1em",
                  fontWeight: "600",
                }}
              >
                {loading ? "Thinking..." : "🛡️ Ask AI"}
              </button>
            </div>
          )}

          {activeTab === "analyze" && (
            <div>
              <p
                style={{ color: "var(--text-secondary)", marginBottom: "16px" }}
              >
                Get AI-powered insights about your reading habits, preferences,
                and collection patterns.
              </p>
              <button
                onClick={() => handleAIRequest("analyze")}
                disabled={loading}
                style={{
                  background: loading
                    ? "#666"
                    : "linear-gradient(135deg, #8b4513 0%, #d2691e 100%)",
                  color: "white",
                  border: "none",
                  padding: "12px 24px",
                  borderRadius: "8px",
                  cursor: loading ? "not-allowed" : "pointer",
                  fontSize: "1em",
                  fontWeight: "600",
                }}
              >
                {loading ? "Analyzing..." : "📊 Analyze Collection"}
              </button>
            </div>
          )}

          {error && (
            <div
              style={{
                marginTop: "20px",
                padding: "16px",
                backgroundColor: "rgba(255, 0, 0, 0.1)",
                borderLeft: "4px solid #ff0000",
                borderRadius: "4px",
                color: "#ff5252",
              }}
            >
              {error}
            </div>
          )}

          {aiResponse && (
            <div
              style={{
                marginTop: "24px",
                padding: "20px",
                backgroundColor: "rgba(139, 69, 19, 0.1)",
                borderRadius: "12px",
                border: "2px solid rgba(139, 69, 19, 0.3)",
              }}
            >
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "8px",
                  marginBottom: "12px",
                }}
              >
                <Bot size={24} color="#FFD700" />
                <h3 style={{ margin: 0, color: "var(--accent-gold)" }}>
                  AI Response
                </h3>
              </div>
              <div
                style={{
                  color: "var(--text-primary)",
                  whiteSpace: "pre-wrap",
                  lineHeight: "1.6",
                }}
              >
                {aiResponse}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
});

AIAssistantModal.displayName = "AIAssistantModal";

// Reading Analytics Modal Component - Feature #28
const ReadingAnalyticsModal = React.memo<{
  isOpen: boolean;
  onClose: () => void;
  books: Book[];
}>(({ isOpen, onClose, books }) => {
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());

  if (!isOpen) return null;

  // Calculate analytics data
  const completedBooks = books.filter(
    (b) => b.status === "completed" && b.date_completed
  );
  const completedByYear = completedBooks.filter((b) => {
    if (!b.date_completed) return false;
    const year = new Date(b.date_completed).getFullYear();
    return year === selectedYear;
  });

  // Reading speed calculation (pages per day)
  const calculateReadingSpeed = () => {
    const booksWithDates = completedBooks.filter(
      (b) => b.date_started && b.date_completed && b.total_pages
    );

    if (booksWithDates.length === 0) return 0;

    const speeds = booksWithDates.map((book) => {
      const start = new Date(book.date_started!).getTime();
      const end = new Date(book.date_completed!).getTime();
      const days = Math.max((end - start) / (1000 * 60 * 60 * 24), 1);
      return (book.total_pages || 0) / days;
    });

    return Math.round(speeds.reduce((a, b) => a + b, 0) / speeds.length);
  };

  // Genre preferences
  const genreData = books.reduce((acc, book) => {
    const cat = book.category || "Uncategorized";
    acc[cat] = (acc[cat] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  const genreChartData = Object.entries(genreData)
    .map(([name, value]) => ({ name, value }))
    .sort((a, b) => b.value - a.value)
    .slice(0, 6);

  // Monthly reading trend
  const monthlyData = Array.from({ length: 12 }, (_, i) => {
    const monthBooks = completedByYear.filter((b) => {
      if (!b.date_completed) return false;
      return new Date(b.date_completed).getMonth() === i;
    });
    return {
      month: [
        "Jan",
        "Feb",
        "Mar",
        "Apr",
        "May",
        "Jun",
        "Jul",
        "Aug",
        "Sep",
        "Oct",
        "Nov",
        "Dec",
      ][i],
      books: monthBooks.length,
      pages: monthBooks.reduce((sum, b) => sum + (b.total_pages || 0), 0),
    };
  });

  // Rating distribution
  const ratingData = [1, 2, 3, 4, 5].map((rating) => ({
    rating: `${rating}⭐`,
    count: books.filter((b) => b.rating === rating).length,
  }));

  const avgRating =
    books.filter((b) => b.rating).length > 0
      ? (
          books.reduce((sum, b) => sum + (b.rating || 0), 0) /
          books.filter((b) => b.rating).length
        ).toFixed(1)
      : "N/A";

  const readingSpeed = calculateReadingSpeed();
  const totalPages = completedBooks.reduce(
    (sum, b) => sum + (b.total_pages || 0),
    0
  );

  return (
    <div
      onClick={onClose}
      style={{
        position: "fixed",
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        backgroundColor: "rgba(0, 0, 0, 0.7)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        zIndex: 1000,
        padding: "20px",
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          backgroundColor: "var(--card-bg)",
          borderRadius: "16px",
          width: "100%",
          maxWidth: "1200px",
          maxHeight: "90vh",
          overflow: "hidden",
          display: "flex",
          flexDirection: "column",
        }}
      >
        <div
          style={{
            padding: "24px",
            borderBottom: "2px solid rgba(139, 69, 19, 0.3)",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
              <BarChart3 size={28} color="#FFD700" />
              <h2
                style={{
                  margin: 0,
                  color: "var(--text-primary)",
                  fontSize: "1.8em",
                }}
              >
                Reading Analytics
              </h2>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: "16px" }}>
              <select
                value={selectedYear}
                onChange={(e) => setSelectedYear(Number(e.target.value))}
                className="analytics-year-select"
                aria-label="Select year for analytics"
                title="Select year"
              >
                {Array.from(
                  { length: 10 },
                  (_, i) => new Date().getFullYear() - i
                ).map((year) => (
                  <option key={year} value={year}>
                    {year}
                  </option>
                ))}
              </select>
              <button
                onClick={onClose}
                style={{
                  background: "none",
                  border: "none",
                  color: "var(--text-secondary)",
                  fontSize: "28px",
                  cursor: "pointer",
                  padding: "4px 12px",
                }}
              >
                ×
              </button>
            </div>
          </div>
        </div>

        <div style={{ padding: "24px", overflowY: "auto", flex: 1 }}>
          {/* Key Stats Grid */}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
              gap: "16px",
              marginBottom: "32px",
            }}
          >
            <div
              style={{
                padding: "20px",
                background:
                  "linear-gradient(135deg, rgba(139, 69, 19, 0.2) 0%, rgba(210, 105, 30, 0.2) 100%)",
                borderRadius: "12px",
                border: "2px solid rgba(139, 69, 19, 0.3)",
              }}
            >
              <div
                style={{
                  fontSize: "0.9em",
                  color: "var(--text-secondary)",
                  marginBottom: "8px",
                }}
              >
                Books Completed
              </div>
              <div
                style={{
                  fontSize: "2.5em",
                  fontWeight: "700",
                  color: "var(--accent-gold)",
                }}
              >
                {completedByYear.length}
              </div>
            </div>
            <div
              style={{
                padding: "20px",
                background:
                  "linear-gradient(135deg, rgba(139, 69, 19, 0.2) 0%, rgba(210, 105, 30, 0.2) 100%)",
                borderRadius: "12px",
                border: "2px solid rgba(139, 69, 19, 0.3)",
              }}
            >
              <div
                style={{
                  fontSize: "0.9em",
                  color: "var(--text-secondary)",
                  marginBottom: "8px",
                }}
              >
                Total Pages
              </div>
              <div
                style={{
                  fontSize: "2.5em",
                  fontWeight: "700",
                  color: "var(--accent-gold)",
                }}
              >
                {totalPages.toLocaleString()}
              </div>
            </div>
            <div
              style={{
                padding: "20px",
                background:
                  "linear-gradient(135deg, rgba(139, 69, 19, 0.2) 0%, rgba(210, 105, 30, 0.2) 100%)",
                borderRadius: "12px",
                border: "2px solid rgba(139, 69, 19, 0.3)",
              }}
            >
              <div
                style={{
                  fontSize: "0.9em",
                  color: "var(--text-secondary)",
                  marginBottom: "8px",
                }}
              >
                Reading Speed
              </div>
              <div
                style={{
                  fontSize: "2.5em",
                  fontWeight: "700",
                  color: "var(--accent-gold)",
                }}
              >
                {readingSpeed}
              </div>
              <div
                style={{ fontSize: "0.8em", color: "var(--text-secondary)" }}
              >
                pages/day
              </div>
            </div>
            <div
              style={{
                padding: "20px",
                background:
                  "linear-gradient(135deg, rgba(139, 69, 19, 0.2) 0%, rgba(210, 105, 30, 0.2) 100%)",
                borderRadius: "12px",
                border: "2px solid rgba(139, 69, 19, 0.3)",
              }}
            >
              <div
                style={{
                  fontSize: "0.9em",
                  color: "var(--text-secondary)",
                  marginBottom: "8px",
                }}
              >
                Avg Rating
              </div>
              <div
                style={{
                  fontSize: "2.5em",
                  fontWeight: "700",
                  color: "var(--accent-gold)",
                }}
              >
                {avgRating}
              </div>
              <div
                style={{ fontSize: "0.8em", color: "var(--text-secondary)" }}
              >
                ⭐ stars
              </div>
            </div>
          </div>

          {/* Charts Section */}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(400px, 1fr))",
              gap: "24px",
            }}
          >
            {/* Monthly Trend Chart - Placeholder (would use recharts in full implementation) */}
            <div
              style={{
                padding: "20px",
                backgroundColor: "var(--bg-secondary)",
                borderRadius: "12px",
                border: "2px solid rgba(139, 69, 19, 0.3)",
              }}
            >
              <h3
                style={{
                  marginTop: 0,
                  color: "var(--text-primary)",
                  fontSize: "1.2em",
                  marginBottom: "20px",
                }}
              >
                📈 Monthly Reading Trend ({selectedYear})
              </h3>
              <div
                style={{ display: "flex", flexDirection: "column", gap: "8px" }}
              >
                {monthlyData
                  .filter((d) => d.books > 0)
                  .map((data, idx) => (
                    <div
                      key={idx}
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "12px",
                      }}
                    >
                      <div
                        style={{
                          width: "40px",
                          color: "var(--text-secondary)",
                          fontSize: "0.9em",
                        }}
                      >
                        {data.month}
                      </div>
                      <div
                        style={{
                          flex: 1,
                          height: "24px",
                          background: "rgba(139, 69, 19, 0.2)",
                          borderRadius: "4px",
                          position: "relative",
                          overflow: "hidden",
                        }}
                      >
                        <div
                          style={{
                            width: `${
                              (data.books /
                                Math.max(...monthlyData.map((d) => d.books))) *
                              100
                            }%`,
                            height: "100%",
                            background:
                              "linear-gradient(90deg, #8b4513, #d2691e)",
                            borderRadius: "4px",
                          }}
                        ></div>
                      </div>
                      <div
                        style={{
                          width: "60px",
                          textAlign: "right",
                          color: "var(--accent-gold)",
                          fontWeight: "600",
                        }}
                      >
                        {data.books} books
                      </div>
                    </div>
                  ))}
              </div>
            </div>

            {/* Genre Preferences */}
            <div
              style={{
                padding: "20px",
                backgroundColor: "var(--bg-secondary)",
                borderRadius: "12px",
                border: "2px solid rgba(139, 69, 19, 0.3)",
              }}
            >
              <h3
                style={{
                  marginTop: 0,
                  color: "var(--text-primary)",
                  fontSize: "1.2em",
                  marginBottom: "20px",
                }}
              >
                📚 Genre Preferences
              </h3>
              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: "12px",
                }}
              >
                {genreChartData.map((genre, idx) => (
                  <div
                    key={idx}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "12px",
                    }}
                  >
                    <div
                      style={{
                        width: "140px",
                        color: "var(--text-primary)",
                        fontSize: "0.9em",
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                        whiteSpace: "nowrap",
                      }}
                    >
                      {genre.name}
                    </div>
                    <div
                      style={{
                        flex: 1,
                        height: "28px",
                        background: "rgba(139, 69, 19, 0.2)",
                        borderRadius: "4px",
                        position: "relative",
                        overflow: "hidden",
                      }}
                    >
                      <div
                        style={{
                          width: `${(genre.value / books.length) * 100}%`,
                          height: "100%",
                          background: `linear-gradient(90deg, hsl(${
                            idx * 60
                          }, 60%, 50%), hsl(${idx * 60 + 30}, 60%, 40%))`,
                          borderRadius: "4px",
                        }}
                      ></div>
                    </div>
                    <div
                      style={{
                        width: "80px",
                        textAlign: "right",
                        color: "var(--accent-gold)",
                        fontWeight: "600",
                      }}
                    >
                      {genre.value} (
                      {((genre.value / books.length) * 100).toFixed(0)}%)
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Rating Distribution */}
            <div
              style={{
                padding: "20px",
                backgroundColor: "var(--bg-secondary)",
                borderRadius: "12px",
                border: "2px solid rgba(139, 69, 19, 0.3)",
              }}
            >
              <h3
                style={{
                  marginTop: 0,
                  color: "var(--text-primary)",
                  fontSize: "1.2em",
                  marginBottom: "20px",
                }}
              >
                ⭐ Rating Distribution
              </h3>
              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: "10px",
                }}
              >
                {ratingData.reverse().map((data, idx) => (
                  <div
                    key={idx}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "12px",
                    }}
                  >
                    <div
                      style={{
                        width: "60px",
                        color: "var(--text-primary)",
                        fontSize: "0.9em",
                      }}
                    >
                      {data.rating}
                    </div>
                    <div
                      style={{
                        flex: 1,
                        height: "28px",
                        background: "rgba(139, 69, 19, 0.2)",
                        borderRadius: "4px",
                        position: "relative",
                        overflow: "hidden",
                      }}
                    >
                      {data.count > 0 && (
                        <div
                          style={{
                            width: `${(data.count / books.length) * 100}%`,
                            height: "100%",
                            background:
                              "linear-gradient(90deg, #ffd700, #ffed4e)",
                            borderRadius: "4px",
                          }}
                        ></div>
                      )}
                    </div>
                    <div
                      style={{
                        width: "60px",
                        textAlign: "right",
                        color: "var(--accent-gold)",
                        fontWeight: "600",
                      }}
                    >
                      {data.count}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Reading Insights */}
            <div
              style={{
                padding: "20px",
                backgroundColor: "var(--bg-secondary)",
                borderRadius: "12px",
                border: "2px solid rgba(139, 69, 19, 0.3)",
              }}
            >
              <h3
                style={{
                  marginTop: 0,
                  color: "var(--text-primary)",
                  fontSize: "1.2em",
                  marginBottom: "20px",
                }}
              >
                💡 Reading Insights
              </h3>
              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: "16px",
                  color: "var(--text-secondary)",
                  fontSize: "0.95em",
                  lineHeight: "1.6",
                }}
              >
                <div>
                  <strong style={{ color: "var(--accent-gold)" }}>
                    Most Active Month:
                  </strong>
                  <br />
                  {
                    monthlyData.reduce(
                      (max, curr) => (curr.books > max.books ? curr : max),
                      monthlyData[0]
                    ).month
                  }{" "}
                  with{" "}
                  {
                    monthlyData.reduce(
                      (max, curr) => (curr.books > max.books ? curr : max),
                      monthlyData[0]
                    ).books
                  }{" "}
                  books
                </div>
                <div>
                  <strong style={{ color: "var(--accent-gold)" }}>
                    Collection Size:
                  </strong>
                  <br />
                  {books.length} total books ({completedBooks.length} completed)
                </div>
                <div>
                  <strong style={{ color: "var(--accent-gold)" }}>
                    Completion Rate:
                  </strong>
                  <br />
                  {((completedBooks.length / books.length) * 100).toFixed(1)}%
                  of your collection
                </div>
                <div>
                  <strong style={{ color: "var(--accent-gold)" }}>
                    Favorite Genre:
                  </strong>
                  <br />
                  {genreChartData[0]?.name || "N/A"} (
                  {genreChartData[0]?.value || 0} books)
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
});

ReadingAnalyticsModal.displayName = "ReadingAnalyticsModal";

// Series Modal Component
const SeriesModal = React.memo<{
  isOpen: boolean;
  onClose: () => void;
  series: BookSeries[];
  books: Book[];
  onCreateSeries: (
    series: Omit<BookSeries, "id" | "user_id" | "created_at" | "updated_at">
  ) => Promise<void>;
  onDeleteSeries: (id: string) => Promise<void>;
  onAssignBook: (
    bookId: string,
    seriesId: string,
    order: number
  ) => Promise<void>;
  onSyncExistingBooks: () => Promise<void>;
}>(
  ({
    isOpen,
    onClose,
    series,
    books,
    onCreateSeries,
    onDeleteSeries,
    onAssignBook,
    onSyncExistingBooks,
  }) => {
    const [newSeriesName, setNewSeriesName] = useState("");
    const [newSeriesDescription, setNewSeriesDescription] = useState("");
    const [selectedSeriesId, setSelectedSeriesId] = useState<string | null>(
      null
    );
    const [isCreating, setIsCreating] = useState(false);

    if (!isOpen) return null;

    const handleCreateSeries = async () => {
      if (!newSeriesName.trim()) return;

      await onCreateSeries({
        name: newSeriesName,
        description: newSeriesDescription,
        total_books: 0,
      });

      setNewSeriesName("");
      setNewSeriesDescription("");
      setIsCreating(false);
    };

    const getSeriesBooks = (seriesId: string) => {
      return books
        .filter((b) => b.series_id === seriesId)
        .sort((a, b) => (a.series_order || 0) - (b.series_order || 0));
    };

    const getSeriesProgress = (seriesId: string) => {
      const seriesBooks = getSeriesBooks(seriesId);
      const completedBooks = seriesBooks.filter(
        (b) => b.status === "completed"
      );
      return seriesBooks.length > 0
        ? (completedBooks.length / seriesBooks.length) * 100
        : 0;
    };

    return (
      <div className="modal-overlay" onClick={onClose}>
        <div
          className="modal-content"
          onClick={(e) => e.stopPropagation()}
          style={{ maxWidth: "900px", maxHeight: "90vh", overflow: "auto" }}
        >
          <div
            style={{
              background: "linear-gradient(135deg, #8b4513 0%, #d2691e 100%)",
              padding: "24px",
              borderRadius: "12px 12px 0 0",
              marginBottom: "24px",
            }}
          >
            <h2
              style={{
                margin: 0,
                color: "white",
                fontSize: "1.8em",
                fontWeight: "700",
              }}
            >
              <BookMarked
                size={28}
                style={{ verticalAlign: "middle", marginRight: "12px" }}
              />
              Book Series Management
            </h2>
            <p style={{ margin: "8px 0 0 0", opacity: 0.9, color: "white" }}>
              Organize your books into series and track your reading progress
            </p>
          </div>

          {!isCreating ? (
            <>
              <div
                style={{ display: "flex", gap: "12px", marginBottom: "20px" }}
              >
                <button
                  onClick={() => setIsCreating(true)}
                  style={{
                    padding: "12px 24px",
                    background:
                      "linear-gradient(135deg, #4a0e4e 0%, #81118f 100%)",
                    color: "white",
                    border: "none",
                    borderRadius: "8px",
                    cursor: "pointer",
                    fontWeight: "600",
                    flex: 1,
                  }}
                >
                  <Plus
                    size={18}
                    style={{ verticalAlign: "middle", marginRight: "8px" }}
                  />
                  Create New Series
                </button>
                <button
                  onClick={onSyncExistingBooks}
                  style={{
                    padding: "12px 24px",
                    background:
                      "linear-gradient(135deg, #1e5a8e 0%, #2980b9 100%)",
                    color: "white",
                    border: "none",
                    borderRadius: "8px",
                    cursor: "pointer",
                    fontWeight: "600",
                    flex: 1,
                  }}
                  title="Match existing books by series name and link them automatically"
                >
                  <BookMarked
                    size={18}
                    style={{ verticalAlign: "middle", marginRight: "8px" }}
                  />
                  Sync Existing Books
                </button>
              </div>
            </>
          ) : (
            <div
              style={{
                padding: "20px",
                background: "rgba(139, 69, 19, 0.1)",
                borderRadius: "8px",
                marginBottom: "20px",
              }}
            >
              <h3 style={{ marginTop: 0 }}>Create New Series</h3>
              <input
                type="text"
                placeholder="Series Name (e.g., Horus Heresy)"
                value={newSeriesName}
                onChange={(e) => setNewSeriesName(e.target.value)}
                style={{
                  width: "100%",
                  padding: "12px",
                  marginBottom: "12px",
                  border: "2px solid rgba(139, 69, 19, 0.3)",
                  borderRadius: "6px",
                  fontSize: "1em",
                }}
              />
              <textarea
                placeholder="Description (optional)"
                value={newSeriesDescription}
                onChange={(e) => setNewSeriesDescription(e.target.value)}
                style={{
                  width: "100%",
                  padding: "12px",
                  marginBottom: "12px",
                  border: "2px solid rgba(139, 69, 19, 0.3)",
                  borderRadius: "6px",
                  fontSize: "1em",
                  minHeight: "80px",
                  resize: "vertical",
                }}
              />
              <div style={{ display: "flex", gap: "12px" }}>
                <button
                  onClick={handleCreateSeries}
                  style={{
                    padding: "10px 20px",
                    background: "#8b4513",
                    color: "white",
                    border: "none",
                    borderRadius: "6px",
                    cursor: "pointer",
                    fontWeight: "600",
                  }}
                >
                  Create Series
                </button>
                <button
                  onClick={() => {
                    setIsCreating(false);
                    setNewSeriesName("");
                    setNewSeriesDescription("");
                  }}
                  style={{
                    padding: "10px 20px",
                    background: "#666",
                    color: "white",
                    border: "none",
                    borderRadius: "6px",
                    cursor: "pointer",
                  }}
                >
                  Cancel
                </button>
              </div>
            </div>
          )}

          <div style={{ display: "grid", gap: "16px" }}>
            {series.length === 0 ? (
              <div
                style={{ textAlign: "center", padding: "40px", opacity: 0.7 }}
              >
                <BookMarked
                  size={48}
                  style={{ opacity: 0.5, marginBottom: "12px" }}
                />
                <p>
                  No series created yet. Create your first series to start
                  organizing!
                </p>
              </div>
            ) : (
              series.map((s) => {
                const seriesBooks = getSeriesBooks(s.id);
                const progress = getSeriesProgress(s.id);

                return (
                  <div
                    key={s.id}
                    style={{
                      padding: "20px",
                      border: "2px solid rgba(139, 69, 19, 0.3)",
                      borderRadius: "12px",
                      background: "rgba(139, 69, 19, 0.05)",
                    }}
                  >
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "flex-start",
                        marginBottom: "12px",
                      }}
                    >
                      <div style={{ flex: 1 }}>
                        <h3 style={{ margin: "0 0 8px 0", color: "#8b4513" }}>
                          {s.name}
                        </h3>
                        {s.description && (
                          <p
                            style={{
                              margin: "0 0 12px 0",
                              opacity: 0.8,
                              fontSize: "0.9em",
                            }}
                          >
                            {s.description}
                          </p>
                        )}
                        <div
                          style={{
                            display: "flex",
                            gap: "16px",
                            fontSize: "0.9em",
                            opacity: 0.8,
                          }}
                        >
                          <span>📚 {seriesBooks.length} books</span>
                          <span>
                            ✅{" "}
                            {
                              seriesBooks.filter(
                                (b) => b.status === "completed"
                              ).length
                            }{" "}
                            completed
                          </span>
                        </div>
                      </div>
                      <button
                        onClick={() => onDeleteSeries(s.id)}
                        style={{
                          padding: "6px 12px",
                          background: "#d32f2f",
                          color: "white",
                          border: "none",
                          borderRadius: "6px",
                          cursor: "pointer",
                          fontSize: "0.85em",
                        }}
                      >
                        Delete
                      </button>
                    </div>

                    {/* Progress Bar */}
                    <div
                      style={{
                        height: "8px",
                        background: "rgba(139, 69, 19, 0.2)",
                        borderRadius: "4px",
                        overflow: "hidden",
                        marginBottom: "16px",
                      }}
                    >
                      <div
                        style={{
                          height: "100%",
                          width: `${progress}%`,
                          background:
                            "linear-gradient(90deg, #8b4513 0%, #d2691e 100%)",
                          transition: "width 0.3s ease",
                        }}
                      />
                    </div>

                    {/* Books in Series */}
                    {seriesBooks.length > 0 && (
                      <div style={{ marginTop: "12px" }}>
                        <h4
                          style={{
                            fontSize: "0.9em",
                            margin: "0 0 8px 0",
                            opacity: 0.8,
                          }}
                        >
                          Books in series:
                        </h4>
                        <div style={{ display: "grid", gap: "8px" }}>
                          {seriesBooks.map((book, index) => (
                            <div
                              key={book.id}
                              style={{
                                padding: "8px 12px",
                                background:
                                  book.status === "completed"
                                    ? "rgba(76, 175, 80, 0.1)"
                                    : "rgba(0,0,0,0.05)",
                                borderRadius: "6px",
                                display: "flex",
                                alignItems: "center",
                                gap: "12px",
                                fontSize: "0.9em",
                              }}
                            >
                              <span
                                style={{
                                  fontWeight: "700",
                                  color: "#8b4513",
                                  minWidth: "32px",
                                  textAlign: "center",
                                  fontSize: "1.1em",
                                }}
                              >
                                {index + 1}
                              </span>
                              <span style={{ flex: 1 }}>{book.title}</span>
                              {book.status === "completed" && (
                                <CheckCircle
                                  size={16}
                                  style={{ color: "#4caf50" }}
                                />
                              )}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>

          <button
            onClick={onClose}
            style={{
              marginTop: "24px",
              padding: "12px 24px",
              background: "#666",
              color: "white",
              border: "none",
              borderRadius: "8px",
              cursor: "pointer",
              width: "100%",
              fontWeight: "600",
            }}
          >
            Close
          </button>
        </div>
      </div>
    );
  }
);

SeriesModal.displayName = "SeriesModal";

// Achievements Modal Component
const AchievementsModal = React.memo<{
  isOpen: boolean;
  onClose: () => void;
  achievements: Achievement[];
  userAchievements: UserAchievement[];
  userGamification: UserGamification | null;
}>(({ isOpen, onClose, achievements, userAchievements, userGamification }) => {
  if (!isOpen) return null;

  const isUnlocked = (achievementId: string) => {
    return userAchievements.some((ua) => ua.achievement_id === achievementId);
  };

  const getProgress = (achievement: Achievement) => {
    if (!userGamification) return 0;

    switch (achievement.requirement_type) {
      case "books_completed":
        return Math.min(
          100,
          (userGamification.total_books_completed /
            achievement.requirement_value) *
            100
        );
      case "pages_read":
        return Math.min(
          100,
          (userGamification.total_pages_read / achievement.requirement_value) *
            100
        );
      case "streak":
        return Math.min(
          100,
          (userGamification.streak_days / achievement.requirement_value) * 100
        );
      case "rating":
        // This would need to be calculated from books with 5-star ratings
        return 0;
      default:
        return 0;
    }
  };

  const getProgressText = (achievement: Achievement) => {
    if (!userGamification) return "0/0";

    switch (achievement.requirement_type) {
      case "books_completed":
        return `${userGamification.total_books_completed}/${achievement.requirement_value}`;
      case "pages_read":
        return `${userGamification.total_pages_read}/${achievement.requirement_value}`;
      case "streak":
        return `${userGamification.streak_days}/${achievement.requirement_value}`;
      case "rating":
        return `0/${achievement.requirement_value}`;
      default:
        return "0/0";
    }
  };

  const totalXpEarned = userAchievements.reduce((sum, ua) => {
    const achievement = achievements.find((a) => a.id === ua.achievement_id);
    return sum + (achievement?.xp_reward || 0);
  }, 0);

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div
        className="modal-content"
        onClick={(e) => e.stopPropagation()}
        style={{ maxWidth: "800px", maxHeight: "90vh", overflow: "auto" }}
      >
        <div
          style={{
            background: "linear-gradient(135deg, #4a0e4e 0%, #81118f 100%)",
            padding: "24px",
            borderRadius: "12px 12px 0 0",
            marginBottom: "24px",
          }}
        >
          <h2
            style={{
              margin: 0,
              color: "white",
              fontSize: "1.8em",
              fontWeight: "700",
            }}
          >
            <Trophy
              size={28}
              style={{
                verticalAlign: "middle",
                marginRight: "12px",
                color: "#FFD700",
              }}
            />
            Achievements
          </h2>
          <p style={{ margin: "8px 0 0 0", opacity: 0.9, color: "white" }}>
            {userAchievements.length} of {achievements.length} unlocked •{" "}
            {totalXpEarned} XP earned
          </p>
        </div>

        {userGamification && (
          <div
            style={{
              padding: "20px",
              background:
                "linear-gradient(135deg, rgba(74, 14, 78, 0.1) 0%, rgba(129, 17, 143, 0.1) 100%)",
              borderRadius: "12px",
              marginBottom: "24px",
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))",
              gap: "16px",
            }}
          >
            <div style={{ textAlign: "center" }}>
              <div
                style={{ fontSize: "2em", fontWeight: "700", color: "#81118f" }}
              >
                {userGamification.level}
              </div>
              <div style={{ fontSize: "0.9em", opacity: 0.8 }}>
                Current Level
              </div>
            </div>
            <div style={{ textAlign: "center" }}>
              <div
                style={{ fontSize: "2em", fontWeight: "700", color: "#FFD700" }}
              >
                {userGamification.xp}
              </div>
              <div style={{ fontSize: "0.9em", opacity: 0.8 }}>Total XP</div>
            </div>
            <div style={{ textAlign: "center" }}>
              <div
                style={{ fontSize: "2em", fontWeight: "700", color: "#FF6B6B" }}
              >
                {userGamification.streak_days}
              </div>
              <div style={{ fontSize: "0.9em", opacity: 0.8 }}>Day Streak</div>
            </div>
          </div>
        )}

        <div style={{ display: "grid", gap: "16px" }}>
          {achievements.map((achievement) => {
            const unlocked = isUnlocked(achievement.id);
            const progress = getProgress(achievement);
            const progressText = getProgressText(achievement);

            return (
              <div
                key={achievement.id}
                style={{
                  padding: "20px",
                  border: `2px solid ${
                    unlocked ? "#4caf50" : "rgba(0,0,0,0.1)"
                  }`,
                  borderRadius: "12px",
                  background: unlocked
                    ? "linear-gradient(135deg, rgba(76, 175, 80, 0.1) 0%, rgba(139, 195, 74, 0.1) 100%)"
                    : "rgba(0,0,0,0.03)",
                  position: "relative",
                  opacity: unlocked ? 1 : 0.7,
                }}
              >
                {unlocked && (
                  <div
                    style={{
                      position: "absolute",
                      top: "12px",
                      right: "12px",
                      background: "#4caf50",
                      color: "white",
                      padding: "4px 12px",
                      borderRadius: "12px",
                      fontSize: "0.75em",
                      fontWeight: "600",
                    }}
                  >
                    ✓ UNLOCKED
                  </div>
                )}

                <div
                  style={{
                    display: "flex",
                    alignItems: "flex-start",
                    gap: "16px",
                  }}
                >
                  <div
                    style={{
                      fontSize: "3em",
                      filter: unlocked ? "none" : "grayscale(100%)",
                      opacity: unlocked ? 1 : 0.3,
                    }}
                  >
                    {achievement.icon}
                  </div>

                  <div style={{ flex: 1 }}>
                    <h3
                      style={{
                        margin: "0 0 4px 0",
                        fontSize: "1.2em",
                        color: unlocked ? "#4caf50" : "inherit",
                      }}
                    >
                      {achievement.name}
                    </h3>
                    <p
                      style={{
                        margin: "0 0 12px 0",
                        opacity: 0.8,
                        fontSize: "0.9em",
                      }}
                    >
                      {achievement.description}
                    </p>

                    {!unlocked && (
                      <>
                        <div
                          style={{
                            height: "6px",
                            background: "rgba(0,0,0,0.1)",
                            borderRadius: "3px",
                            overflow: "hidden",
                            marginBottom: "6px",
                          }}
                        >
                          <div
                            style={{
                              height: "100%",
                              width: `${progress}%`,
                              background:
                                "linear-gradient(90deg, #4a0e4e 0%, #81118f 100%)",
                              transition: "width 0.3s ease",
                            }}
                          />
                        </div>
                        <div style={{ fontSize: "0.85em", opacity: 0.7 }}>
                          Progress: {progressText}
                        </div>
                      </>
                    )}

                    <div
                      style={{
                        marginTop: "12px",
                        display: "flex",
                        alignItems: "center",
                        gap: "8px",
                        fontSize: "0.9em",
                        fontWeight: "600",
                        color: "#FFD700",
                      }}
                    >
                      <Zap size={16} />
                      {achievement.xp_reward} XP
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        <button
          onClick={onClose}
          style={{
            marginTop: "24px",
            padding: "12px 24px",
            background: "#666",
            color: "white",
            border: "none",
            borderRadius: "8px",
            cursor: "pointer",
            width: "100%",
            fontWeight: "600",
          }}
        >
          Close
        </button>
      </div>
    </div>
  );
});

AchievementsModal.displayName = "AchievementsModal";

// Auth Modal Component (not used in current design but available)
const AuthModal: React.FC<{
  mode: "signin" | "signup";
  onClose: () => void;
  onSwitchMode: () => void;
}> = () => {
  // Implementation similar to AuthScreen but as a modal
  return null;
};

export default WH40KBookTracker;
