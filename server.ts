import express from "express";
import { createServer as createViteServer } from "vite";
import Database from "better-sqlite3";
import { v4 as uuidv4 } from "uuid";

const db = new Database("database.sqlite");

// Initialize Database Schema
db.exec(`
  CREATE TABLE IF NOT EXISTS services (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    category TEXT NOT NULL,
    default_price REAL NOT NULL,
    active INTEGER NOT NULL DEFAULT 1
  );

  CREATE TABLE IF NOT EXISTS service_commissions (
    id TEXT PRIMARY KEY,
    service_id TEXT NOT NULL,
    name TEXT NOT NULL,
    commission_percent REAL NOT NULL,
    FOREIGN KEY(service_id) REFERENCES services(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS collaborators (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    active INTEGER NOT NULL DEFAULT 1,
    commission_type TEXT DEFAULT 'stage',
    commission_value REAL DEFAULT 0
  );

  CREATE TABLE IF NOT EXISTS transactions (
    id TEXT PRIMARY KEY,
    date TEXT NOT NULL,
    customer_name TEXT,
    vehicle_plate TEXT,
    vehicle_model TEXT,
    service_id TEXT NOT NULL,
    applied_price REAL NOT NULL,
    discount_value REAL NOT NULL,
    final_price REAL NOT NULL,
    total_commission_value REAL NOT NULL,
    notes TEXT,
    FOREIGN KEY(service_id) REFERENCES services(id)
  );

  CREATE TABLE IF NOT EXISTS transaction_collaborators (
    id TEXT PRIMARY KEY,
    transaction_id TEXT NOT NULL,
    collaborator_id TEXT NOT NULL,
    stage_name TEXT NOT NULL,
    commission_value REAL NOT NULL,
    FOREIGN KEY(transaction_id) REFERENCES transactions(id) ON DELETE CASCADE,
    FOREIGN KEY(collaborator_id) REFERENCES collaborators(id)
  );
`);

try {
  db.exec("ALTER TABLE collaborators ADD COLUMN commission_type TEXT DEFAULT 'stage'");
  db.exec("ALTER TABLE collaborators ADD COLUMN commission_value REAL DEFAULT 0");
} catch (e) {
  // Columns likely already exist
}

try {
  db.exec("ALTER TABLE transactions ADD COLUMN customer_name TEXT");
} catch (e) {
  // Column likely already exists
}

// Insert default data if tables are empty
const servicesCount = db.prepare("SELECT COUNT(*) as count FROM services").get() as { count: number };
if (servicesCount.count === 0) {
  const s1 = uuidv4();
  db.prepare("INSERT INTO services (id, name, category, default_price, active) VALUES (?, ?, ?, ?, ?)").run(s1, 'Lavagem Técnica SUV', 'Grande', 150, 1);
  db.prepare("INSERT INTO service_commissions (id, service_id, name, commission_percent) VALUES (?, ?, ?, ?)").run(uuidv4(), s1, 'Lavação', 10);
  db.prepare("INSERT INTO service_commissions (id, service_id, name, commission_percent) VALUES (?, ?, ?, ?)").run(uuidv4(), s1, 'Acabamento', 10);

  const s2 = uuidv4();
  db.prepare("INSERT INTO services (id, name, category, default_price, active) VALUES (?, ?, ?, ?, ?)").run(s2, 'Lavagem Simples', 'Pequeno', 50, 1);
  db.prepare("INSERT INTO service_commissions (id, service_id, name, commission_percent) VALUES (?, ?, ?, ?)").run(uuidv4(), s2, 'Geral', 30);
}

const collabCount = db.prepare("SELECT COUNT(*) as count FROM collaborators").get() as { count: number };
if (collabCount.count === 0) {
  const insertCollab = db.prepare("INSERT INTO collaborators (id, name, active) VALUES (?, ?, ?)");
  insertCollab.run(uuidv4(), 'João Silva', 1);
  insertCollab.run(uuidv4(), 'Maria Santos', 1);
}

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // --- API ROUTES ---

  // Services
  app.get("/api/services", (req, res) => {
    const services = db.prepare("SELECT * FROM services").all();
    const commissions = db.prepare("SELECT * FROM service_commissions").all();

    const result = services.map((s: any) => ({
      ...s,
      active: s.active === 1,
      commissions: commissions.filter((c: any) => c.service_id === s.id)
    }));

    res.json(result);
  });

  app.post("/api/services", (req, res) => {
    const { name, category, default_price, commissions } = req.body;
    const id = uuidv4();

    const transaction = db.transaction(() => {
      db.prepare("INSERT INTO services (id, name, category, default_price, active) VALUES (?, ?, ?, ?, 1)")
        .run(id, name, category, default_price);

      if (commissions && Array.isArray(commissions)) {
        const insertComm = db.prepare("INSERT INTO service_commissions (id, service_id, name, commission_percent) VALUES (?, ?, ?, ?)");
        for (const c of commissions) {
          insertComm.run(uuidv4(), id, c.name, c.commission_percent);
        }
      }
    });

    transaction();

    const savedCommissions = db.prepare("SELECT * FROM service_commissions WHERE service_id = ?").all(id);
    res.json({ id, name, category, default_price, active: true, commissions: savedCommissions });
  });

  app.put("/api/services/:id", (req, res) => {
    const { id } = req.params;
    const { name, category, default_price, active, commissions } = req.body;

    const transaction = db.transaction(() => {
      if (active !== undefined) {
        db.prepare("UPDATE services SET active = ? WHERE id = ?").run(active ? 1 : 0, id);
      } else {
        db.prepare("UPDATE services SET name = ?, category = ?, default_price = ? WHERE id = ?")
          .run(name, category, default_price, id);

        if (commissions && Array.isArray(commissions)) {
          db.prepare("DELETE FROM service_commissions WHERE service_id = ?").run(id);
          const insertComm = db.prepare("INSERT INTO service_commissions (id, service_id, name, commission_percent) VALUES (?, ?, ?, ?)");
          for (const c of commissions) {
            insertComm.run(uuidv4(), id, c.name, c.commission_percent);
          }
        }
      }
    });

    transaction();
    res.json({ success: true });
  });

  app.delete("/api/services/:id", (req, res) => {
    const { id } = req.params;
    const transaction = db.transaction(() => {
      db.prepare("DELETE FROM service_commissions WHERE service_id = ?").run(id);
      db.prepare("DELETE FROM services WHERE id = ?").run(id);
    });
    transaction();
    res.json({ success: true });
  });

  // Collaborators
  app.get("/api/collaborators", (req, res) => {
    const collaborators = db.prepare("SELECT * FROM collaborators").all();
    res.json(collaborators.map((c: any) => ({ ...c, active: c.active === 1 })));
  });

  app.post("/api/collaborators", (req, res) => {
    const { name, commission_type = 'stage', commission_value = 0 } = req.body;
    const id = uuidv4();
    db.prepare("INSERT INTO collaborators (id, name, active, commission_type, commission_value) VALUES (?, ?, 1, ?, ?)").run(id, name, commission_type, commission_value);
    res.json({ id, name, active: true, commission_type, commission_value });
  });

  app.put("/api/collaborators/:id", (req, res) => {
    const { id } = req.params;
    const { name, active, commission_type, commission_value } = req.body;

    if (active !== undefined) {
      db.prepare("UPDATE collaborators SET active = ? WHERE id = ?").run(active ? 1 : 0, id);
    } else {
      db.prepare("UPDATE collaborators SET name = ?, commission_type = ?, commission_value = ? WHERE id = ?").run(name, commission_type || 'stage', commission_value || 0, id);
    }
    res.json({ success: true });
  });

  app.delete("/api/collaborators/:id", (req, res) => {
    db.prepare("DELETE FROM collaborators WHERE id = ?").run(req.params.id);
    res.json({ success: true });
  });

  // Transactions
  app.get("/api/transactions", (req, res) => {
    const transactions = db.prepare("SELECT * FROM transactions").all();
    const result = transactions.map((t: any) => {
      const collabs = db.prepare("SELECT id, collaborator_id, stage_name, commission_value FROM transaction_collaborators WHERE transaction_id = ?").all(t.id);
      return {
        ...t,
        transaction_collaborators: collabs
      };
    });
    res.json(result);
  });

  app.post("/api/transactions", (req, res) => {
    const { customer_name, vehicle_plate, vehicle_model, service_id, applied_price, discount_value, final_price, total_commission_value, transaction_collaborators, notes } = req.body;
    const id = uuidv4();
    const date = new Date().toISOString();

    const insertTx = db.prepare("INSERT INTO transactions (id, date, customer_name, vehicle_plate, vehicle_model, service_id, applied_price, discount_value, final_price, total_commission_value, notes) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)");
    const insertCollab = db.prepare("INSERT INTO transaction_collaborators (id, transaction_id, collaborator_id, stage_name, commission_value) VALUES (?, ?, ?, ?, ?)");

    const transaction = db.transaction(() => {
      insertTx.run(id, date, customer_name || null, vehicle_plate || null, vehicle_model || null, service_id, applied_price, discount_value, final_price, total_commission_value, notes || null);
      for (const tc of transaction_collaborators) {
        insertCollab.run(uuidv4(), id, tc.collaborator_id, tc.stage_name, tc.commission_value);
      }
    });

    transaction();
    res.json({ id, date, customer_name, vehicle_plate, vehicle_model, service_id, applied_price, discount_value, final_price, total_commission_value, transaction_collaborators, notes });
  });

  app.put("/api/transactions/:id", (req, res) => {
    try {
      const { id } = req.params;
      const { customer_name, vehicle_plate, vehicle_model, service_id, applied_price, discount_value, final_price, total_commission_value, transaction_collaborators, notes } = req.body;
      console.log("PUT /api/transactions/:id payload:", req.body);

      // We do not change the original date
      const updateTx = db.prepare("UPDATE transactions SET customer_name = ?, vehicle_plate = ?, vehicle_model = ?, service_id = ?, applied_price = ?, discount_value = ?, final_price = ?, total_commission_value = ?, notes = ? WHERE id = ?");
      const deleteCollabs = db.prepare("DELETE FROM transaction_collaborators WHERE transaction_id = ?");
      const insertCollab = db.prepare("INSERT INTO transaction_collaborators (id, transaction_id, collaborator_id, stage_name, commission_value) VALUES (?, ?, ?, ?, ?)");

      const transaction = db.transaction(() => {
        updateTx.run(customer_name || null, vehicle_plate || null, vehicle_model || null, service_id, applied_price, discount_value, final_price, total_commission_value, notes || null, id);

        // Re-insert collaborators
        deleteCollabs.run(id);
        for (const tc of transaction_collaborators) {
          insertCollab.run(uuidv4(), id, tc.collaborator_id, tc.stage_name, tc.commission_value);
        }
      });

      transaction();

      // Return updated transaction (requires merging current date since we didn't update it)
      const updatedRecord = db.prepare("SELECT * FROM transactions WHERE id = ?").get(id);
      res.json({ ...updatedRecord, transaction_collaborators });
    } catch (err) {
      console.error("Error updating transaction:", err);
      res.status(500).json({ error: "Failed to update" });
    }
  });

  app.delete("/api/transactions/:id", (req, res) => {
    const { id } = req.params;
    const transaction = db.transaction(() => {
      db.prepare("DELETE FROM transaction_collaborators WHERE transaction_id = ?").run(id);
      db.prepare("DELETE FROM transactions WHERE id = ?").run(id);
    });
    transaction();
    res.json({ success: true });
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    // Serve static files in production
    app.use(express.static("dist"));
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
