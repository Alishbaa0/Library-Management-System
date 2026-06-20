/* ============================================================
   db.js  –  LMS Local Database  (localStorage-backed)
   All pages import this one file. No server needed.
   ============================================================ */

const DB = {

  /* ── internal helpers ─────────────────────────────── */
  _get(key)       { return JSON.parse(localStorage.getItem(key) || "[]"); },
  _set(key, data) { localStorage.setItem(key, JSON.stringify(data)); },

  /* ── SEED default books on first run ──────────────── */
  seed() {
    if (localStorage.getItem("lms_seeded")) return;
    const books = [
      { bookID:"B101", bookName:"Software Engineering",  author:"Ian Sommerville" },
      { bookID:"B102", bookName:"Data Structures",        author:"Sahni"           },
      { bookID:"B103", bookName:"Operating Systems",      author:"Galvin"          },
      { bookID:"B104", bookName:"DBMS",                   author:"Korth"           },
      { bookID:"B105", bookName:"Computer Networks",      author:"Tanenbaum"       },
      { bookID:"B106", bookName:"AI Basics",              author:"Russell"         },
      { bookID:"B107", bookName:"Machine Learning",       author:"Andrew Ng"       },
      { bookID:"B108", bookName:"Cyber Security",         author:"Stallings"       },
      { bookID:"B109", bookName:"Web Development",        author:"MDN"             },
      { bookID:"B110", bookName:"Java Programming",       author:"James Gosling"   },
      { bookID:"B111", bookName:"Python Basics",          author:"Guido"           },
      { bookID:"B112", bookName:"C++ Fundamentals",       author:"Bjarne"          },
      { bookID:"B113", bookName:"English Literature",     author:"Wordsworth"      },
      { bookID:"B114", bookName:"Urdu Poetry",            author:"Faiz"            },
      { bookID:"B115", bookName:"World History",          author:"Zinn"            },
      { bookID:"B116", bookName:"Physics Basics",         author:"Newton"          },
      { bookID:"B117", bookName:"Chemistry",              author:"Curie"           },
      { bookID:"B118", bookName:"Maths",                  author:"Thomas"          },
      { bookID:"B119", bookName:"Graphic Design",         author:"Adobe"           },
      { bookID:"B120", bookName:"UI UX",                  author:"Google"          },
      { bookID:"B121", bookName:"Pottery Art",            author:"Ali Crafts"      },
      { bookID:"B122", bookName:"Ceramics",               author:"Studio"          },
      { bookID:"B123", bookName:"Clay Art",               author:"Handmade"        },
      { bookID:"B124", bookName:"Business",               author:"Drucker"         },
      { bookID:"B125", bookName:"Economics",              author:"Smith"           },
      { bookID:"B126", bookName:"Mobile Dev",             author:"Google"          },
      { bookID:"B127", bookName:"Android",                author:"Android Studio"  },
      { bookID:"B128", bookName:"Creative Writing",       author:"Keats"           },
      { bookID:"B129", bookName:"Storytelling",           author:"Writer Hub"      },
      { bookID:"B130", bookName:"General Science",        author:"Science Board"   }
    ];
    this._set("lms_books", books);
    this._set("lms_students",  []);
    this._set("lms_issued",    []);
    this._set("lms_returned",  []);
    this._set("lms_activity",  []);
    localStorage.setItem("lms_seeded", "1");
  },

  /* ── ACTIVITY LOG ─────────────────────────────────── */
  logActivity(msg) {
    const log = this._get("lms_activity");
    log.unshift({ msg, time: new Date().toLocaleString() });
    if (log.length > 20) log.pop();
    this._set("lms_activity", log);
  },

  /* ══════════════════════════════════════════════════
     BOOKS
     ══════════════════════════════════════════════════ */
  getBooks()  { return this._get("lms_books"); },

  addBook(bookName, author, bookID) {
    if (!bookName || !author || !bookID)
      return { ok: false, msg: "⚠️ All fields are required." };
    const books = this.getBooks();
    if (books.find(b => b.bookID === bookID))
      return { ok: false, msg: "❌ Book ID already exists." };
    books.push({ bookID, bookName, author });
    this._set("lms_books", books);
    this.logActivity(`📚 Book added: ${bookName} (${bookID})`);
    return { ok: true, msg: "✅ Book Added Successfully!" };
  },

  deleteBook(bookID) {
    // Cannot delete if currently issued
    const issued = this._get("lms_issued");
    if (issued.find(i => i.bookID === bookID && i.status === "issued"))
      return { ok: false, msg: "❌ Cannot delete – book is currently issued." };
    const books = this.getBooks().filter(b => b.bookID !== bookID);
    this._set("lms_books", books);
    this.logActivity(`🗑️ Book deleted: ${bookID}`);
    return { ok: true, msg: "✅ Book Deleted." };
  },

  /* issuedCount for a bookID */
  issuedCount(bookID) {
    return this._get("lms_issued").filter(i => i.bookID === bookID && i.status === "issued").length;
  },

  /* is book currently available? */
  isAvailable(bookID) {
    return this.issuedCount(bookID) === 0;
  },

  /* ══════════════════════════════════════════════════
     STUDENTS
     ══════════════════════════════════════════════════ */
  getStudents() { return this._get("lms_students"); },

  _registerStudent(studentName, studentID) {
    const students = this.getStudents();
    if (!students.find(s => s.studentID === studentID)) {
      students.push({ studentID, studentName, joinedAt: new Date().toLocaleDateString() });
      this._set("lms_students", students);
    }
  },

  /* ══════════════════════════════════════════════════
     ISSUE BOOK
     ══════════════════════════════════════════════════ */
  issueBook(studentName, studentID, bookID, issueDate) {
    if (!studentName || !studentID || !bookID || !issueDate)
      return { ok: false, msg: "⚠️ All fields are required." };

    const book = this.getBooks().find(b => b.bookID === bookID);
    if (!book)
      return { ok: false, msg: "❌ Book ID not found in library." };

    if (!this.isAvailable(bookID))
      return { ok: false, msg: "❌ Book is already issued to someone." };

    const issued = this._get("lms_issued");
    issued.push({
      id: Date.now(),
      studentName, studentID, bookID,
      bookName: book.bookName,
      issueDate,
      status: "issued"
    });
    this._set("lms_issued", issued);
    this._registerStudent(studentName, studentID);
    this.logActivity(`📤 ${book.bookName} issued to ${studentName}`);
    return { ok: true, msg: "✅ Book Issued Successfully!" };
  },

  /* ══════════════════════════════════════════════════
     RETURN BOOK
     ══════════════════════════════════════════════════ */
  returnBook(studentID, bookID, returnDate) {
    if (!studentID || !bookID || !returnDate)
      return { ok: false, msg: "⚠️ All fields are required." };

    const issued = this._get("lms_issued");
    const record = issued.find(i => i.studentID === studentID && i.bookID === bookID && i.status === "issued");
    if (!record)
      return { ok: false, msg: "❌ No active issue found for this Student ID + Book ID." };

    // Fine calc: >10 days → Rs 500
    const days = Math.ceil(
      (new Date(returnDate) - new Date(record.issueDate)) / (1000 * 60 * 60 * 24)
    );
    const fine = days > 10 ? 500 : 0;

    // Mark issued record
    record.status = "returned";
    this._set("lms_issued", issued);

    // Save return record
    const returned = this._get("lms_returned");
    returned.push({
      id: Date.now(),
      studentName: record.studentName,
      studentID, bookID,
      bookName: record.bookName,
      issueDate: record.issueDate,
      returnDate, days, fine,
      returnedAt: new Date().toLocaleString()
    });
    this._set("lms_returned", returned);
    this.logActivity(`📥 ${record.bookName} returned by ${record.studentName}${fine ? " – Fine Rs."+fine : ""}`);

    return {
      ok: true,
      msg: fine
        ? `✅ Returned! 🔴 Fine: Rs. ${fine} (${days} days late)`
        : `✅ Book Returned Successfully! 🟢 No Fine (${days} days)`,
      fine, days
    };
  },

  /* ══════════════════════════════════════════════════
     DASHBOARD STATS
     ══════════════════════════════════════════════════ */
  getStats() {
    const today = new Date().toLocaleDateString();
    const issued   = this._get("lms_issued");
    const returned = this._get("lms_returned");
    return {
      totalBooks:     this.getBooks().length,
      totalStudents:  this.getStudents().length,
      issuedBooks:    issued.filter(i => i.status === "issued").length,
      returnedBooks:  returned.length,
      todayIssued:    issued.filter(i => new Date(i.issueDate).toLocaleDateString() === today).length,
      todayReturned:  returned.filter(r => new Date(r.returnDate).toLocaleDateString() === today).length,
      pending:        issued.filter(i => i.status === "issued").length,
      newStudents:    this.getStudents().filter(s => s.joinedAt === today).length
    };
  },

  getActivity() { return this._get("lms_activity"); },

  /* ══════════════════════════════════════════════════
     LOGIN  (simple session via sessionStorage)
     ══════════════════════════════════════════════════ */
  login(name, id) {
    if (!name || !id)
      return { ok: false, msg: "⚠️ Please enter Name and Student ID." };
    this._registerStudent(name, id);
    sessionStorage.setItem("lms_user", JSON.stringify({ name, id }));
    this.logActivity(`👤 ${name} logged in`);
    return { ok: true };
  },

  logout() {
    sessionStorage.removeItem("lms_user");
  },

  currentUser() {
    return JSON.parse(sessionStorage.getItem("lms_user") || "null");
  }
};

// Auto-seed on first load
DB.seed();
