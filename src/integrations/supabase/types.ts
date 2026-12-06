export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.18"
  }
  public: {
    Tables: {
      categories: {
        Row: {
          active: boolean
          created_at: string
          id: string
          name: string
          sort_order: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          created_at?: string
          id?: string
          name: string
          sort_order?: number
          updated_at?: string
        }
        Update: {
          active?: boolean
          created_at?: string
          id?: string
          name?: string
          sort_order?: number
          updated_at?: string
        }
        Relationships: []
      }
      commercial_representative_commission_rates: {
        Row: {
          rate: number
          representative_id: string
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          rate: number
          representative_id: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          rate?: number
          representative_id?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "commercial_representative_commission_rat_representative_id_fkey"
            columns: ["representative_id"]
            isOneToOne: true
            referencedRelation: "commercial_representatives"
            referencedColumns: ["id"]
          },
        ]
      }
      commercial_representative_details: {
        Row: {
          address_number: string
          city: string
          cpf: string
          map_url: string
          neighborhood: string
          phone: string
          postal_code: string
          region: string
          representative_id: string
          rg: string
          service_cities: string
          state: string
          street_address: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          address_number?: string
          city?: string
          cpf?: string
          map_url?: string
          neighborhood?: string
          phone?: string
          postal_code?: string
          region?: string
          representative_id: string
          rg?: string
          service_cities?: string
          state?: string
          street_address?: string
          updated_at?: string
        }
        Update: {
          address_number?: string
          city?: string
          cpf?: string
          map_url?: string
          neighborhood?: string
          phone?: string
          postal_code?: string
          region?: string
          representative_id?: string
          rg?: string
          service_cities?: string
          state?: string
          street_address?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "commercial_representative_details_representative_id_fkey"
            columns: ["representative_id"]
            isOneToOne: true
            referencedRelation: "commercial_representatives"
            referencedColumns: ["id"]
          },
        ]
      }
      commercial_representatives: {
        Row: {
          active: boolean
          created_at: string
          email: string
          full_name: string
          id: string
          phone: string | null
          updated_at: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          created_at?: string
          email: string
          full_name: string
          id?: string
          phone?: string | null
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          active?: boolean
          created_at?: string
          email?: string
          full_name?: string
          id?: string
          phone?: string | null
          updated_at?: string
          user_id?: string | null
        }
        Relationships: []
      }
      commercial_settings: {
        Row: {
          id: boolean
          max_discount_pct: number
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          id?: boolean
          max_discount_pct?: number
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          id?: boolean
          max_discount_pct?: number
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
      customers: {
        Row: {
          address: string | null
          buyer: string | null
          carrier: string | null
          carrier_phone: string | null
          cep: string | null
          city: string | null
          cnpj: string | null
          company_name: string
          created_at: string
          deleted_at: string | null
          district: string | null
          email: string | null
          favorite: boolean
          id: string
          last_order_at: string | null
          notes: string | null
          order_class: number | null
          phone: string | null
          seller_id: string
          state: string | null
          state_registration: string | null
          trade_name: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          address?: string | null
          buyer?: string | null
          carrier?: string | null
          carrier_phone?: string | null
          cep?: string | null
          city?: string | null
          cnpj?: string | null
          company_name: string
          created_at?: string
          deleted_at?: string | null
          district?: string | null
          email?: string | null
          favorite?: boolean
          id?: string
          last_order_at?: string | null
          notes?: string | null
          order_class?: number | null
          phone?: string | null
          seller_id?: string
          state?: string | null
          state_registration?: string | null
          trade_name?: string | null
          updated_at?: string
        }
        Update: {
          address?: string | null
          buyer?: string | null
          carrier?: string | null
          carrier_phone?: string | null
          cep?: string | null
          city?: string | null
          cnpj?: string | null
          company_name?: string
          created_at?: string
          deleted_at?: string | null
          district?: string | null
          email?: string | null
          favorite?: boolean
          id?: string
          last_order_at?: string | null
          notes?: string | null
          order_class?: number | null
          phone?: string | null
          seller_id?: string
          state?: string | null
          state_registration?: string | null
          trade_name?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      order_items: {
        Row: {
          application: string
          category: string
          code: string
          created_at: string
          discount_pct: number
          id: string
          line_total: number
          manufacturer: string
          net_price: number
          order_id: string
          product_id: string | null
          quantity: number
          unit_price: number
        }
        ComputedFields: never
        Insert: {
          application?: string
          category?: string
          code: string
          created_at?: string
          discount_pct?: number
          id?: string
          line_total: number
          manufacturer?: string
          net_price: number
          order_id: string
          product_id?: string | null
          quantity: number
          unit_price: number
        }
        Update: {
          application?: string
          category?: string
          code?: string
          created_at?: string
          discount_pct?: number
          id?: string
          line_total?: number
          manufacturer?: string
          net_price?: number
          order_id?: string
          product_id?: string | null
          quantity?: number
          unit_price?: number
        }
        Relationships: [
          {
            foreignKeyName: "order_items_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "order_items_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      orders: {
        Row: {
          buyer: string | null
          carrier: string | null
          created_at: string
          customer_id: string | null
          customer_snapshot: NonNullable<Json>
          delivery: string | null
          id: string
          item_count: number
          kind: string
          notes: string | null
          number: number
          payment_term: string
          seller_id: string
          status: string
          subtotal: number
          total: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          buyer?: string | null
          carrier?: string | null
          created_at?: string
          customer_id?: string | null
          customer_snapshot?: NonNullable<Json>
          delivery?: string | null
          id?: string
          item_count?: number
          kind?: string
          notes?: string | null
          number?: number
          payment_term: string
          seller_id?: string
          status?: string
          subtotal?: number
          total?: number
          updated_at?: string
        }
        Update: {
          buyer?: string | null
          carrier?: string | null
          created_at?: string
          customer_id?: string | null
          customer_snapshot?: NonNullable<Json>
          delivery?: string | null
          id?: string
          item_count?: number
          kind?: string
          notes?: string | null
          number?: number
          payment_term?: string
          seller_id?: string
          status?: string
          subtotal?: number
          total?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "orders_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
        ]
      }
      person_territories: {
        Row: {
          city_base: string
          map_url: string
          region: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          city_base?: string
          map_url?: string
          region?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          city_base?: string
          map_url?: string
          region?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      products: {
        Row: {
          active: boolean
          application: string
          brand: string | null
          catalog_page: number | null
          category_id: string
          code: string
          created_at: string
          id: string
          image_url: string | null
          ipi_percent: number | null
          manufacturer: string
          price_30: number | null
          price_30_45_60: number | null
          price_30_45_60_75: number | null
          price_cash: number | null
          price_note: string | null
          refs: string
          search_text: string | null
          stock: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          application?: string
          brand?: string | null
          catalog_page?: number | null
          category_id: string
          code: string
          created_at?: string
          id?: string
          image_url?: string | null
          ipi_percent?: number | null
          manufacturer?: string
          price_30?: number | null
          price_30_45_60?: number | null
          price_30_45_60_75?: number | null
          price_cash?: number | null
          price_note?: string | null
          refs?: string
          search_text?: never
          stock?: number
          updated_at?: string
        }
        Update: {
          active?: boolean
          application?: string
          brand?: string | null
          catalog_page?: number | null
          category_id?: string
          code?: string
          created_at?: string
          id?: string
          image_url?: string | null
          ipi_percent?: number | null
          manufacturer?: string
          price_30?: number | null
          price_30_45_60?: number | null
          price_30_45_60_75?: number | null
          price_cash?: number | null
          price_note?: string | null
          refs?: string
          search_text?: never
          stock?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "products_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
        ]
      }
      products_backup_20261109: {
        Row: {
          active: boolean | null
          application: string | null
          brand: string | null
          catalog_page: number | null
          category_id: string | null
          code: string | null
          created_at: string | null
          id: string | null
          image_url: string | null
          manufacturer: string | null
          price_30: number | null
          price_30_45_60: number | null
          price_30_45_60_75: number | null
          price_cash: number | null
          price_note: string | null
          refs: string | null
          search_text: string | null
          stock: number | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          active?: boolean | null
          application?: string | null
          brand?: string | null
          catalog_page?: number | null
          category_id?: string | null
          code?: string | null
          created_at?: string | null
          id?: string | null
          image_url?: string | null
          manufacturer?: string | null
          price_30?: number | null
          price_30_45_60?: number | null
          price_30_45_60_75?: number | null
          price_cash?: number | null
          price_note?: string | null
          refs?: string | null
          search_text?: string | null
          stock?: number | null
          updated_at?: string | null
        }
        Update: {
          active?: boolean | null
          application?: string | null
          brand?: string | null
          catalog_page?: number | null
          category_id?: string | null
          code?: string | null
          created_at?: string | null
          id?: string | null
          image_url?: string | null
          manufacturer?: string | null
          price_30?: number | null
          price_30_45_60?: number | null
          price_30_45_60_75?: number | null
          price_cash?: number | null
          price_note?: string | null
          refs?: string | null
          search_text?: string | null
          stock?: number | null
          updated_at?: string | null
        }
        Relationships: []
      }
      profiles: {
        Row: {
          access_active: boolean
          attribution: string
          created_at: string
          email: string
          full_name: string
          id: string
          phone: string | null
          site_role: string
          supervisor_id: string | null
          territory_cities: string | null
          territory_uf: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          access_active?: boolean
          attribution?: string
          created_at?: string
          email?: string
          full_name?: string
          id: string
          phone?: string | null
          site_role?: string
          supervisor_id?: string | null
          territory_cities?: string | null
          territory_uf?: string | null
          updated_at?: string
        }
        Update: {
          access_active?: boolean
          attribution?: string
          created_at?: string
          email?: string
          full_name?: string
          id?: string
          phone?: string | null
          site_role?: string
          supervisor_id?: string | null
          territory_cities?: string | null
          territory_uf?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "profiles_supervisor_id_fkey"
            columns: ["supervisor_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      representative_area_ddds: {
        Row: {
          ddds: string
          representative_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          ddds?: string
          representative_id: string
          updated_at?: string
        }
        Update: {
          ddds?: string
          representative_id?: string
          updated_at?: string
        }
        Relationships: []
      }
      representative_private_details: {
        Row: {
          city: string | null
          cpf: string | null
          neighborhood: string | null
          postal_code: string | null
          rg: string | null
          service_cities: string | null
          slug: string
          state: string | null
          street_address: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          city?: string | null
          cpf?: string | null
          neighborhood?: string | null
          postal_code?: string | null
          rg?: string | null
          service_cities?: string | null
          slug: string
          state?: string | null
          street_address?: string | null
          updated_at?: string
        }
        Update: {
          city?: string | null
          cpf?: string | null
          neighborhood?: string | null
          postal_code?: string | null
          rg?: string | null
          service_cities?: string | null
          slug?: string
          state?: string | null
          street_address?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "representative_private_details_slug_fkey"
            columns: ["slug"]
            isOneToOne: true
            referencedRelation: "representative_profiles"
            referencedColumns: ["slug"]
          },
        ]
      }
      representative_profiles: {
        Row: {
          email: string | null
          full_name: string
          phone: string | null
          region: string
          slug: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          email?: string | null
          full_name: string
          phone?: string | null
          region: string
          slug: string
          updated_at?: string
        }
        Update: {
          email?: string | null
          full_name?: string
          phone?: string | null
          region?: string
          slug?: string
          updated_at?: string
        }
        Relationships: []
      }
      salesperson_commission_rates: {
        Row: {
          rate: number
          updated_at: string
          updated_by: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          rate: number
          updated_at?: string
          updated_by?: string | null
          user_id: string
        }
        Update: {
          rate?: number
          updated_at?: string
          updated_by?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "salesperson_commission_rates_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      supplier_commissions: {
        Row: {
          manufacturer: string
          order_id: string
          paid_at: string | null
          rate: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          manufacturer: string
          order_id: string
          paid_at?: string | null
          rate: number
          updated_at?: string
        }
        Update: {
          manufacturer?: string
          order_id?: string
          paid_at?: string | null
          rate?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "supplier_commissions_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      access_context: { Args: Record<PropertyKey, never>; Returns: Json }
      admin_set_commercial_representative_commission: {
        Args: { p_rate: number; p_representative: string }
        Returns: undefined
      }
      admin_set_max_discount: { Args: { p_max: number }; Returns: undefined }
      admin_set_person: {
        Args: {
          p_active: boolean
          p_cities: string
          p_role: string
          p_supervisor: string
          p_uf: string
          p_user: string
        }
        Returns: undefined
      }
      admin_set_profile_attribution: {
        Args: { p_attribution: string; p_target_user: string }
        Returns: undefined
      }
      admin_set_salesperson_commission: {
        Args: { p_rate: number; p_user: string }
        Returns: undefined
      }
      admin_supplier_commissions: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      admin_update_person_contact: {
        Args: { p_name: string; p_phone: string; p_user: string }
        Returns: undefined
      }
      can_sell: { Args: Record<PropertyKey, never>; Returns: boolean }
      catalog_products: { Args: Record<PropertyKey, never>; Returns: Json }
      create_order: { Args: { payload: Json }; Returns: string }
      customer_order_minimum: { Args: { class: number }; Returns: number }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_active_commercial_representative: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      is_admin: { Args: Record<PropertyKey, never>; Returns: boolean }
      list_public_representatives: {
        Args: Record<PropertyKey, never>
        Returns: {
          city: string
          full_name: string
          id: string
          phone: string
          photo_id: string
          region: string
          uf: string
        }[]
      }
      order_discount_limit: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      save_supplier_commission: {
        Args: {
          p_manufacturer: string
          p_order_id: string
          p_paid: boolean
          p_rate: number
        }
        Returns: undefined
      }
      update_order_status: {
        Args: { new_status: string; order_id: string }
        Returns: undefined
      }
    }
    Enums: {
      app_role: "admin" | "seller"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      app_role: ["admin", "seller"],
    },
  },
} as const
