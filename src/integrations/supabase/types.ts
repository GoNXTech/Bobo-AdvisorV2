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
    PostgrestVersion: "13.0.5"
  }
  public: {
    Tables: {
      business_cases: {
        Row: {
          annual_savings: number
          competitive_advantage: string | null
          created_at: string
          current_situation: string | null
          executive_summary: string | null
          id: string
          payback_period: number | null
          pdf_url: string | null
          productivity_improvements: string | null
          project_id: string | null
          project_name: string
          proposed_solution: string | null
          related_quote_id: string | null
          risk_mitigation: string | null
          roi_percentage: number
          status: string
          total_investment: number
          updated_at: string
          user_id: string
        }
        Insert: {
          annual_savings?: number
          competitive_advantage?: string | null
          created_at?: string
          current_situation?: string | null
          executive_summary?: string | null
          id?: string
          payback_period?: number | null
          pdf_url?: string | null
          productivity_improvements?: string | null
          project_id?: string | null
          project_name: string
          proposed_solution?: string | null
          related_quote_id?: string | null
          risk_mitigation?: string | null
          roi_percentage?: number
          status?: string
          total_investment?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          annual_savings?: number
          competitive_advantage?: string | null
          created_at?: string
          current_situation?: string | null
          executive_summary?: string | null
          id?: string
          payback_period?: number | null
          pdf_url?: string | null
          productivity_improvements?: string | null
          project_id?: string | null
          project_name?: string
          proposed_solution?: string | null
          related_quote_id?: string | null
          risk_mitigation?: string | null
          roi_percentage?: number
          status?: string
          total_investment?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "business_cases_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "business_cases_related_quote_id_fkey"
            columns: ["related_quote_id"]
            isOneToOne: false
            referencedRelation: "quotes"
            referencedColumns: ["id"]
          },
        ]
      }
      conversations: {
        Row: {
          context: Json | null
          created_at: string | null
          id: string
          messages: Json
          project_id: string | null
          updated_at: string | null
          user_id: string
        }
        Insert: {
          context?: Json | null
          created_at?: string | null
          id?: string
          messages?: Json
          project_id?: string | null
          updated_at?: string | null
          user_id: string
        }
        Update: {
          context?: Json | null
          created_at?: string | null
          id?: string
          messages?: Json
          project_id?: string | null
          updated_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "conversations_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "conversations_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      deal_registrations: {
        Row: {
          approval_date: string | null
          approval_expected_date: string | null
          arrow_reference: string | null
          close_date: string | null
          created_at: string | null
          customer_name: string | null
          deal_number: string
          id: string
          metadata: Json | null
          opportunity_value: number | null
          project_id: string | null
          protected_margin: number | null
          quote_id: string | null
          rebate_percentage: number | null
          rejection_reason: string | null
          status: string
          submission_date: string | null
          updated_at: string | null
          user_id: string
          vendor: string
          vendor_reference: string | null
        }
        Insert: {
          approval_date?: string | null
          approval_expected_date?: string | null
          arrow_reference?: string | null
          close_date?: string | null
          created_at?: string | null
          customer_name?: string | null
          deal_number: string
          id?: string
          metadata?: Json | null
          opportunity_value?: number | null
          project_id?: string | null
          protected_margin?: number | null
          quote_id?: string | null
          rebate_percentage?: number | null
          rejection_reason?: string | null
          status?: string
          submission_date?: string | null
          updated_at?: string | null
          user_id: string
          vendor: string
          vendor_reference?: string | null
        }
        Update: {
          approval_date?: string | null
          approval_expected_date?: string | null
          arrow_reference?: string | null
          close_date?: string | null
          created_at?: string | null
          customer_name?: string | null
          deal_number?: string
          id?: string
          metadata?: Json | null
          opportunity_value?: number | null
          project_id?: string | null
          protected_margin?: number | null
          quote_id?: string | null
          rebate_percentage?: number | null
          rejection_reason?: string | null
          status?: string
          submission_date?: string | null
          updated_at?: string | null
          user_id?: string
          vendor?: string
          vendor_reference?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "deal_registrations_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "deal_registrations_quote_id_fkey"
            columns: ["quote_id"]
            isOneToOne: false
            referencedRelation: "quotes"
            referencedColumns: ["id"]
          },
        ]
      }
      products: {
        Row: {
          brand: string
          category: string
          created_at: string | null
          description: string | null
          distributor_cost: number
          id: string
          image_url: string | null
          in_stock: boolean | null
          msrp: number
          name: string
          nxt_margin: number
          sku: string
          specifications: Json | null
          suggested_price: number
        }
        Insert: {
          brand: string
          category: string
          created_at?: string | null
          description?: string | null
          distributor_cost: number
          id?: string
          image_url?: string | null
          in_stock?: boolean | null
          msrp: number
          name: string
          nxt_margin: number
          sku: string
          specifications?: Json | null
          suggested_price: number
        }
        Update: {
          brand?: string
          category?: string
          created_at?: string | null
          description?: string | null
          distributor_cost?: number
          id?: string
          image_url?: string | null
          in_stock?: boolean | null
          msrp?: number
          name?: string
          nxt_margin?: number
          sku?: string
          specifications?: Json | null
          suggested_price?: number
        }
        Relationships: []
      }
      profiles: {
        Row: {
          company_name: string
          company_size: string | null
          created_at: string | null
          email: string
          financial_approvers: Json | null
          full_name: string
          id: string
          industry: string | null
          role: string | null
          updated_at: string | null
        }
        Insert: {
          company_name: string
          company_size?: string | null
          created_at?: string | null
          email: string
          financial_approvers?: Json | null
          full_name: string
          id: string
          industry?: string | null
          role?: string | null
          updated_at?: string | null
        }
        Update: {
          company_name?: string
          company_size?: string | null
          created_at?: string | null
          email?: string
          financial_approvers?: Json | null
          full_name?: string
          id?: string
          industry?: string | null
          role?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      projects: {
        Row: {
          budget_allocated: number | null
          created_at: string
          department: string | null
          description: string | null
          id: string
          name: string
          status: string
          status_history: Json
          tags: string[] | null
          target_date: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          budget_allocated?: number | null
          created_at?: string
          department?: string | null
          description?: string | null
          id?: string
          name: string
          status?: string
          status_history?: Json
          tags?: string[] | null
          target_date?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          budget_allocated?: number | null
          created_at?: string
          department?: string | null
          description?: string | null
          id?: string
          name?: string
          status?: string
          status_history?: Json
          tags?: string[] | null
          target_date?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      purchase_order_items: {
        Row: {
          created_at: string | null
          id: string
          po_id: string
          product_name: string
          quantity: number
          sku: string | null
          specifications: Json | null
          total_price: number
          unit_price: number
          vendor: string | null
        }
        Insert: {
          created_at?: string | null
          id?: string
          po_id: string
          product_name: string
          quantity?: number
          sku?: string | null
          specifications?: Json | null
          total_price: number
          unit_price: number
          vendor?: string | null
        }
        Update: {
          created_at?: string | null
          id?: string
          po_id?: string
          product_name?: string
          quantity?: number
          sku?: string | null
          specifications?: Json | null
          total_price?: number
          unit_price?: number
          vendor?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "purchase_order_items_po_id_fkey"
            columns: ["po_id"]
            isOneToOne: false
            referencedRelation: "purchase_orders"
            referencedColumns: ["id"]
          },
        ]
      }
      purchase_orders: {
        Row: {
          arrow_confirmation: string | null
          arrow_order_id: string | null
          billing_address: Json | null
          confirmed_at: string | null
          created_at: string | null
          deal_registration_id: string | null
          delivered_at: string | null
          error_message: string | null
          estimated_delivery_date: string | null
          id: string
          payment_terms: string | null
          po_number: string
          project_id: string | null
          quote_id: string | null
          shipped_at: string | null
          shipping_address: Json | null
          shipping_method: string | null
          status: string
          submitted_at: string | null
          submitted_to_vendor_at: string | null
          total_amount: number | null
          tracking_number: string | null
          updated_at: string | null
          user_id: string
          vendor: string | null
          vendor_order_number: string | null
          vendor_response: Json | null
          workflow_status: string | null
          workflow_steps: Json | null
        }
        Insert: {
          arrow_confirmation?: string | null
          arrow_order_id?: string | null
          billing_address?: Json | null
          confirmed_at?: string | null
          created_at?: string | null
          deal_registration_id?: string | null
          delivered_at?: string | null
          error_message?: string | null
          estimated_delivery_date?: string | null
          id?: string
          payment_terms?: string | null
          po_number: string
          project_id?: string | null
          quote_id?: string | null
          shipped_at?: string | null
          shipping_address?: Json | null
          shipping_method?: string | null
          status?: string
          submitted_at?: string | null
          submitted_to_vendor_at?: string | null
          total_amount?: number | null
          tracking_number?: string | null
          updated_at?: string | null
          user_id: string
          vendor?: string | null
          vendor_order_number?: string | null
          vendor_response?: Json | null
          workflow_status?: string | null
          workflow_steps?: Json | null
        }
        Update: {
          arrow_confirmation?: string | null
          arrow_order_id?: string | null
          billing_address?: Json | null
          confirmed_at?: string | null
          created_at?: string | null
          deal_registration_id?: string | null
          delivered_at?: string | null
          error_message?: string | null
          estimated_delivery_date?: string | null
          id?: string
          payment_terms?: string | null
          po_number?: string
          project_id?: string | null
          quote_id?: string | null
          shipped_at?: string | null
          shipping_address?: Json | null
          shipping_method?: string | null
          status?: string
          submitted_at?: string | null
          submitted_to_vendor_at?: string | null
          total_amount?: number | null
          tracking_number?: string | null
          updated_at?: string | null
          user_id?: string
          vendor?: string | null
          vendor_order_number?: string | null
          vendor_response?: Json | null
          workflow_status?: string | null
          workflow_steps?: Json | null
        }
        Relationships: [
          {
            foreignKeyName: "purchase_orders_deal_registration_id_fkey"
            columns: ["deal_registration_id"]
            isOneToOne: false
            referencedRelation: "deal_registrations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "purchase_orders_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "purchase_orders_quote_id_fkey"
            columns: ["quote_id"]
            isOneToOne: false
            referencedRelation: "quotes"
            referencedColumns: ["id"]
          },
        ]
      }
      quote_approval_history: {
        Row: {
          action: string
          actor_email: string
          actor_name: string | null
          created_at: string | null
          id: string
          ip_address: string | null
          metadata: Json | null
          notes: string | null
          quote_id: string | null
          user_agent: string | null
        }
        Insert: {
          action: string
          actor_email: string
          actor_name?: string | null
          created_at?: string | null
          id?: string
          ip_address?: string | null
          metadata?: Json | null
          notes?: string | null
          quote_id?: string | null
          user_agent?: string | null
        }
        Update: {
          action?: string
          actor_email?: string
          actor_name?: string | null
          created_at?: string | null
          id?: string
          ip_address?: string | null
          metadata?: Json | null
          notes?: string | null
          quote_id?: string | null
          user_agent?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "quote_approval_history_quote_id_fkey"
            columns: ["quote_id"]
            isOneToOne: false
            referencedRelation: "quotes"
            referencedColumns: ["id"]
          },
        ]
      }
      quotes: {
        Row: {
          approval_notes: string | null
          approval_requested_at: string | null
          approval_token: string | null
          approved_at: string | null
          approved_by_email: string | null
          budget_cycle: string | null
          budget_cycle_custom: Json | null
          conversation_id: string | null
          created_at: string | null
          deal_registration_id: string | null
          deal_registration_status: string | null
          denial_reason: string | null
          denied_at: string | null
          evaluation_started_at: string | null
          expiration_period_days: number
          expires_at: string
          financial_approver_email: string | null
          financial_approver_name: string | null
          id: string
          inventory_status: Json | null
          is_renewal: boolean
          last_inventory_check: string | null
          notes: string | null
          original_quote_id: string | null
          products: Json
          project_id: string | null
          purchased_at: string | null
          quote_number: string
          renewal_date: string | null
          stage: string
          stage_history: Json
          status: string
          total_amount: number
          updated_at: string | null
          user_id: string
        }
        Insert: {
          approval_notes?: string | null
          approval_requested_at?: string | null
          approval_token?: string | null
          approved_at?: string | null
          approved_by_email?: string | null
          budget_cycle?: string | null
          budget_cycle_custom?: Json | null
          conversation_id?: string | null
          created_at?: string | null
          deal_registration_id?: string | null
          deal_registration_status?: string | null
          denial_reason?: string | null
          denied_at?: string | null
          evaluation_started_at?: string | null
          expiration_period_days?: number
          expires_at: string
          financial_approver_email?: string | null
          financial_approver_name?: string | null
          id?: string
          inventory_status?: Json | null
          is_renewal?: boolean
          last_inventory_check?: string | null
          notes?: string | null
          original_quote_id?: string | null
          products: Json
          project_id?: string | null
          purchased_at?: string | null
          quote_number: string
          renewal_date?: string | null
          stage?: string
          stage_history?: Json
          status?: string
          total_amount: number
          updated_at?: string | null
          user_id: string
        }
        Update: {
          approval_notes?: string | null
          approval_requested_at?: string | null
          approval_token?: string | null
          approved_at?: string | null
          approved_by_email?: string | null
          budget_cycle?: string | null
          budget_cycle_custom?: Json | null
          conversation_id?: string | null
          created_at?: string | null
          deal_registration_id?: string | null
          deal_registration_status?: string | null
          denial_reason?: string | null
          denied_at?: string | null
          evaluation_started_at?: string | null
          expiration_period_days?: number
          expires_at?: string
          financial_approver_email?: string | null
          financial_approver_name?: string | null
          id?: string
          inventory_status?: Json | null
          is_renewal?: boolean
          last_inventory_check?: string | null
          notes?: string | null
          original_quote_id?: string | null
          products?: Json
          project_id?: string | null
          purchased_at?: string | null
          quote_number?: string
          renewal_date?: string | null
          stage?: string
          stage_history?: Json
          status?: string
          total_amount?: number
          updated_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "quotes_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "conversations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "quotes_deal_registration_id_fkey"
            columns: ["deal_registration_id"]
            isOneToOne: false
            referencedRelation: "deal_registrations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "quotes_original_quote_id_fkey"
            columns: ["original_quote_id"]
            isOneToOne: false
            referencedRelation: "quotes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "quotes_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "quotes_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      user_notifications: {
        Row: {
          created_at: string | null
          id: string
          message: string
          metadata: Json | null
          read: boolean | null
          title: string
          type: string
          updated_at: string | null
          user_id: string
        }
        Insert: {
          created_at?: string | null
          id?: string
          message: string
          metadata?: Json | null
          read?: boolean | null
          title: string
          type: string
          updated_at?: string | null
          user_id: string
        }
        Update: {
          created_at?: string | null
          id?: string
          message?: string
          metadata?: Json | null
          read?: boolean | null
          title?: string
          type?: string
          updated_at?: string | null
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      [_ in never]: never
    }
    Enums: {
      [_ in never]: never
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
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
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {},
  },
} as const
