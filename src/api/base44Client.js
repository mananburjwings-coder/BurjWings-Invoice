// --- src/api/base44Client.js ---
import { createClient } from "@supabase/supabase-js";

// Replace these with your actual Supabase Project details
const SUPABASE_URL = "https://lrvpnduzfebpwgclsuje.supabase.co";
const SUPABASE_ANON_KEY =
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImxydnBuZHV6ZmVicHdnY2xzdWplIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Njg5OTM5OTMsImV4cCI6MjA4NDU2OTk5M30.YpHTEGRWiWQchGE4Rv8YHp63y1G2mgBya4FLbFPw5sY";

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

// Helper to create the CRUD pattern used by Base44 AI
const createEntity = (tableName) => ({
  list: async (order = "created_at") => {
    const descending = order.startsWith("-");
    const column = descending ? order.substring(1) : order;
    const { data, error } = await supabase
      .from(tableName)
      .select("*")
      .order(column === "created_date" ? "created_at" : column, {
        ascending: !descending,
      });

    if (error) throw error;
    return data;
  },
  create: async (payload) => {
    const { data, error } = await supabase
      .from(tableName)
      .insert([payload])
      .select();
    if (error) throw error;
    return data[0];
  },
  update: async (id, payload) => {
    const { data, error } = await supabase
      .from(tableName)
      .update(payload)
      .eq("id", id)
      .select();
    if (error) throw error;
    return data[0];
  },
  delete: async (id) => {
    const { error } = await supabase.from(tableName).delete().eq("id", id);
    if (error) throw error;
    return true;
  },
});

export const base44 = {
  // Authentication methods
  auth: {
    me: async () => {
      return {
        id: "local-user",
        email: "admin@test.com",
        branch: "Dubai Branch",
      };
    },
    updateMe: async (data) => {
      console.log("Updating branch to:", data.branch);
      return { success: true };
    },
  },

  // Database Entities
  entities: {
    Attraction: createEntity("attractions"),
    Transportation: createEntity("transportation"),
    Hotel: createEntity("hotels"),
    Invoice: createEntity("invoices"),
    Visa: createEntity("visa_rates"),
    CashBook: createEntity("cashbook"),
    Profit: createEntity("profits"),
    // CONNECTED SIC TRANSPORT HERE
    SicTransport: createEntity("sic_transports"), 
  },

  // Integration tools
  UploadFile: async ({ file }) => {
    const fileExt = file.name.split(".").pop();
    const fileName = `${Date.now()}-${Math.floor(Math.random() * 1000)}.${fileExt}`;
    const filePath = `receipts/${fileName}`;

    const { data, error: uploadError } = await supabase.storage
      .from("base44-prod")
      .upload(filePath, file, {
        cacheControl: "3600",
        upsert: false,
      });

    if (uploadError) {
      console.error("Upload Process Error:", uploadError);
      throw uploadError;
    }

    const { data: urlData } = supabase.storage
      .from("base44-prod")
      .getPublicUrl(filePath);

    return { file_url: urlData.publicUrl };
  },

  integrations: {
    Core: {
      UploadFile: async ({ file }) => {
        const fileExt = file.name.split(".").pop();
        const fileName = `${Math.random()}.${fileExt}`;
        const filePath = `receipts/${fileName}`;

        const { error: uploadError } = await supabase.storage
          .from("base44-prod")
          .upload(filePath, file);

        if (uploadError) throw uploadError;

        const { data } = supabase.storage
          .from("base44-prod")
          .getPublicUrl(filePath);

        return { file_url: data.publicUrl };
      },
      SendEmail: async (payload) => {
        console.log("Email Payload:", payload);
        return { success: true };
      },
    },
  },
};