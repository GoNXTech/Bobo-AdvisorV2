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
      api_request_log: {
        Row: {
          created_at: string | null
          distributor_name: string | null
          endpoint: string
          error_code: string | null
          error_message: string | null
          error_occurred: boolean | null
          http_method: string
          id: string
          initiated_by: string | null
          related_quote_id: string | null
          request_payload: Json | null
          request_purpose: string | null
          response_body: Json | null
          response_status: number | null
          response_time_ms: number | null
        }
        Insert: {
          created_at?: string | null
          distributor_name?: string | null
          endpoint: string
          error_code?: string | null
          error_message?: string | null
          error_occurred?: boolean | null
          http_method: string
          id?: string
          initiated_by?: string | null
          related_quote_id?: string | null
          request_payload?: Json | null
          request_purpose?: string | null
          response_body?: Json | null
          response_status?: number | null
          response_time_ms?: number | null
        }
        Update: {
          created_at?: string | null
          distributor_name?: string | null
          endpoint?: string
          error_code?: string | null
          error_message?: string | null
          error_occurred?: boolean | null
          http_method?: string
          id?: string
          initiated_by?: string | null
          related_quote_id?: string | null
          request_payload?: Json | null
          request_purpose?: string | null
          response_body?: Json | null
          response_status?: number | null
          response_time_ms?: number | null
        }
        Relationships: []
      }
      bobo_conversations: {
        Row: {
          bobo_helpfulness_rating: number | null
          bobo_messages: number | null
          business_case_generated_id: string | null
          contained_budget_constraints: boolean | null
          contained_competitor_mentions: boolean | null
          contained_pricing_questions: boolean | null
          contained_technical_questions: boolean | null
          contained_urgency_signals: boolean | null
          conversation_quality_score: number | null
          conversation_title: string | null
          conversation_type: string | null
          created_at: string | null
          ended_at: string | null
          id: string
          last_message_at: string | null
          outcome: string | null
          quote_generated_id: string | null
          session_id: string
          started_at: string | null
          total_messages: number | null
          updated_at: string | null
          user_company: string | null
          user_company_size: string | null
          user_id: string
          user_industry: string | null
          user_messages: number | null
          user_role: string | null
          user_satisfaction_rating: number | null
        }
        Insert: {
          bobo_helpfulness_rating?: number | null
          bobo_messages?: number | null
          business_case_generated_id?: string | null
          contained_budget_constraints?: boolean | null
          contained_competitor_mentions?: boolean | null
          contained_pricing_questions?: boolean | null
          contained_technical_questions?: boolean | null
          contained_urgency_signals?: boolean | null
          conversation_quality_score?: number | null
          conversation_title?: string | null
          conversation_type?: string | null
          created_at?: string | null
          ended_at?: string | null
          id?: string
          last_message_at?: string | null
          outcome?: string | null
          quote_generated_id?: string | null
          session_id: string
          started_at?: string | null
          total_messages?: number | null
          updated_at?: string | null
          user_company?: string | null
          user_company_size?: string | null
          user_id: string
          user_industry?: string | null
          user_messages?: number | null
          user_role?: string | null
          user_satisfaction_rating?: number | null
        }
        Update: {
          bobo_helpfulness_rating?: number | null
          bobo_messages?: number | null
          business_case_generated_id?: string | null
          contained_budget_constraints?: boolean | null
          contained_competitor_mentions?: boolean | null
          contained_pricing_questions?: boolean | null
          contained_technical_questions?: boolean | null
          contained_urgency_signals?: boolean | null
          conversation_quality_score?: number | null
          conversation_title?: string | null
          conversation_type?: string | null
          created_at?: string | null
          ended_at?: string | null
          id?: string
          last_message_at?: string | null
          outcome?: string | null
          quote_generated_id?: string | null
          session_id?: string
          started_at?: string | null
          total_messages?: number | null
          updated_at?: string | null
          user_company?: string | null
          user_company_size?: string | null
          user_id?: string
          user_industry?: string | null
          user_messages?: number | null
          user_role?: string | null
          user_satisfaction_rating?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "bobo_conversations_business_case_generated_id_fkey"
            columns: ["business_case_generated_id"]
            isOneToOne: false
            referencedRelation: "business_cases"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bobo_conversations_quote_generated_id_fkey"
            columns: ["quote_generated_id"]
            isOneToOne: false
            referencedRelation: "quotes"
            referencedColumns: ["id"]
          },
        ]
      }
      bobo_messages: {
        Row: {
          confidence_score: number | null
          conversation_id: string
          created_at: string | null
          detected_intent: string | null
          device_type: string | null
          id: string
          mentioned_budget: number | null
          mentioned_price_range: Json | null
          mentioned_products: Json | null
          mentioned_quantity: number | null
          mentioned_timeline: string | null
          mentioned_vendors: Json | null
          mentions_competition: boolean | null
          message_sequence: number
          message_text: string
          parent_message_id: string | null
          response_time_ms: number | null
          role: string
          sentiment: string | null
          sentiment_score: number | null
          shows_decision_authority: boolean | null
          shows_price_sensitivity: boolean | null
          shows_technical_expertise: boolean | null
          shows_urgency: boolean | null
          tokens_used: number | null
          user_id: string
          was_helpful: boolean | null
        }
        Insert: {
          confidence_score?: number | null
          conversation_id: string
          created_at?: string | null
          detected_intent?: string | null
          device_type?: string | null
          id?: string
          mentioned_budget?: number | null
          mentioned_price_range?: Json | null
          mentioned_products?: Json | null
          mentioned_quantity?: number | null
          mentioned_timeline?: string | null
          mentioned_vendors?: Json | null
          mentions_competition?: boolean | null
          message_sequence: number
          message_text: string
          parent_message_id?: string | null
          response_time_ms?: number | null
          role: string
          sentiment?: string | null
          sentiment_score?: number | null
          shows_decision_authority?: boolean | null
          shows_price_sensitivity?: boolean | null
          shows_technical_expertise?: boolean | null
          shows_urgency?: boolean | null
          tokens_used?: number | null
          user_id: string
          was_helpful?: boolean | null
        }
        Update: {
          confidence_score?: number | null
          conversation_id?: string
          created_at?: string | null
          detected_intent?: string | null
          device_type?: string | null
          id?: string
          mentioned_budget?: number | null
          mentioned_price_range?: Json | null
          mentioned_products?: Json | null
          mentioned_quantity?: number | null
          mentioned_timeline?: string | null
          mentioned_vendors?: Json | null
          mentions_competition?: boolean | null
          message_sequence?: number
          message_text?: string
          parent_message_id?: string | null
          response_time_ms?: number | null
          role?: string
          sentiment?: string | null
          sentiment_score?: number | null
          shows_decision_authority?: boolean | null
          shows_price_sensitivity?: boolean | null
          shows_technical_expertise?: boolean | null
          shows_urgency?: boolean | null
          tokens_used?: number | null
          user_id?: string
          was_helpful?: boolean | null
        }
        Relationships: [
          {
            foreignKeyName: "bobo_messages_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "bobo_conversations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bobo_messages_parent_message_id_fkey"
            columns: ["parent_message_id"]
            isOneToOne: false
            referencedRelation: "bobo_messages"
            referencedColumns: ["id"]
          },
        ]
      }
      bobo_product_interactions: {
        Row: {
          conversation_id: string
          created_at: string | null
          id: string
          interaction_type: string
          message_id: string | null
          price_discussed: number | null
          product_category: string | null
          product_name: string
          product_sku: string | null
          product_vendor: string | null
          quantity_discussed: number | null
          user_id: string
          was_added_to_quote: boolean | null
          was_positive_sentiment: boolean | null
        }
        Insert: {
          conversation_id: string
          created_at?: string | null
          id?: string
          interaction_type: string
          message_id?: string | null
          price_discussed?: number | null
          product_category?: string | null
          product_name: string
          product_sku?: string | null
          product_vendor?: string | null
          quantity_discussed?: number | null
          user_id: string
          was_added_to_quote?: boolean | null
          was_positive_sentiment?: boolean | null
        }
        Update: {
          conversation_id?: string
          created_at?: string | null
          id?: string
          interaction_type?: string
          message_id?: string | null
          price_discussed?: number | null
          product_category?: string | null
          product_name?: string
          product_sku?: string | null
          product_vendor?: string | null
          quantity_discussed?: number | null
          user_id?: string
          was_added_to_quote?: boolean | null
          was_positive_sentiment?: boolean | null
        }
        Relationships: [
          {
            foreignKeyName: "bobo_product_interactions_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "bobo_conversations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bobo_product_interactions_message_id_fkey"
            columns: ["message_id"]
            isOneToOne: false
            referencedRelation: "bobo_messages"
            referencedColumns: ["id"]
          },
        ]
      }
      business_case_versions: {
        Row: {
          annual_savings: number
          business_case_id: string | null
          change_summary: string | null
          competitive_advantage: string | null
          created_at: string | null
          created_by: string | null
          current_situation: string | null
          executive_summary: string | null
          expected_benefits: string | null
          generated_document: Json | null
          id: string
          implementation_time: string | null
          is_current: boolean | null
          is_draft: boolean | null
          payback_period_months: number | null
          problem_statement: string | null
          productivity_improvements: string | null
          project_name: string
          proposed_solution: string | null
          risk_mitigation: string | null
          risks: string | null
          roi_percentage: number | null
          save_type: string | null
          target_audience: string | null
          total_investment: number
          urgency: string | null
          user_id: string
          version_label: string | null
          version_number: number
        }
        Insert: {
          annual_savings?: number
          business_case_id?: string | null
          change_summary?: string | null
          competitive_advantage?: string | null
          created_at?: string | null
          created_by?: string | null
          current_situation?: string | null
          executive_summary?: string | null
          expected_benefits?: string | null
          generated_document?: Json | null
          id?: string
          implementation_time?: string | null
          is_current?: boolean | null
          is_draft?: boolean | null
          payback_period_months?: number | null
          problem_statement?: string | null
          productivity_improvements?: string | null
          project_name: string
          proposed_solution?: string | null
          risk_mitigation?: string | null
          risks?: string | null
          roi_percentage?: number | null
          save_type?: string | null
          target_audience?: string | null
          total_investment?: number
          urgency?: string | null
          user_id: string
          version_label?: string | null
          version_number: number
        }
        Update: {
          annual_savings?: number
          business_case_id?: string | null
          change_summary?: string | null
          competitive_advantage?: string | null
          created_at?: string | null
          created_by?: string | null
          current_situation?: string | null
          executive_summary?: string | null
          expected_benefits?: string | null
          generated_document?: Json | null
          id?: string
          implementation_time?: string | null
          is_current?: boolean | null
          is_draft?: boolean | null
          payback_period_months?: number | null
          problem_statement?: string | null
          productivity_improvements?: string | null
          project_name?: string
          proposed_solution?: string | null
          risk_mitigation?: string | null
          risks?: string | null
          roi_percentage?: number | null
          save_type?: string | null
          target_audience?: string | null
          total_investment?: number
          urgency?: string | null
          user_id?: string
          version_label?: string | null
          version_number?: number
        }
        Relationships: [
          {
            foreignKeyName: "business_case_versions_business_case_id_fkey"
            columns: ["business_case_id"]
            isOneToOne: false
            referencedRelation: "business_cases"
            referencedColumns: ["id"]
          },
        ]
      }
      business_cases: {
        Row: {
          annual_savings: number
          competitive_advantage: string | null
          created_at: string
          current_situation: string | null
          current_version_id: string | null
          executive_summary: string | null
          expected_benefits: string | null
          id: string
          implementation_time: string | null
          is_draft: boolean | null
          last_draft_saved_at: string | null
          payback_period: number | null
          pdf_url: string | null
          problem_statement: string | null
          productivity_improvements: string | null
          project_id: string | null
          project_name: string
          proposed_solution: string | null
          related_quote_id: string | null
          risk_mitigation: string | null
          risks: string | null
          roi_percentage: number
          status: string
          target_audience: string | null
          total_investment: number
          updated_at: string
          urgency: string | null
          user_id: string
          version_count: number | null
        }
        Insert: {
          annual_savings?: number
          competitive_advantage?: string | null
          created_at?: string
          current_situation?: string | null
          current_version_id?: string | null
          executive_summary?: string | null
          expected_benefits?: string | null
          id?: string
          implementation_time?: string | null
          is_draft?: boolean | null
          last_draft_saved_at?: string | null
          payback_period?: number | null
          pdf_url?: string | null
          problem_statement?: string | null
          productivity_improvements?: string | null
          project_id?: string | null
          project_name: string
          proposed_solution?: string | null
          related_quote_id?: string | null
          risk_mitigation?: string | null
          risks?: string | null
          roi_percentage?: number
          status?: string
          target_audience?: string | null
          total_investment?: number
          updated_at?: string
          urgency?: string | null
          user_id: string
          version_count?: number | null
        }
        Update: {
          annual_savings?: number
          competitive_advantage?: string | null
          created_at?: string
          current_situation?: string | null
          current_version_id?: string | null
          executive_summary?: string | null
          expected_benefits?: string | null
          id?: string
          implementation_time?: string | null
          is_draft?: boolean | null
          last_draft_saved_at?: string | null
          payback_period?: number | null
          pdf_url?: string | null
          problem_statement?: string | null
          productivity_improvements?: string | null
          project_id?: string | null
          project_name?: string
          proposed_solution?: string | null
          related_quote_id?: string | null
          risk_mitigation?: string | null
          risks?: string | null
          roi_percentage?: number
          status?: string
          target_audience?: string | null
          total_investment?: number
          updated_at?: string
          urgency?: string | null
          user_id?: string
          version_count?: number | null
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
      customer_intelligence_profiles: {
        Row: {
          average_conversation_quality: number | null
          average_messages_per_conversation: number | null
          average_quote_value: number | null
          average_satisfaction_rating: number | null
          average_time_to_decision_days: number | null
          brand_preference_strength: number | null
          competitor_comparison_frequency: number | null
          competitors_mentioned: Json | null
          conversion_rate: number | null
          created_at: string | null
          decision_speed_score: number | null
          frequently_discussed_topics: Json | null
          goals: Json | null
          id: string
          is_exploring_security_solutions: boolean | null
          is_planning_cloud_migration: boolean | null
          is_ready_for_laptop_refresh: boolean | null
          is_ready_for_server_upgrade: boolean | null
          last_conversation_at: string | null
          most_active_day_of_week: string | null
          most_active_time_of_day: string | null
          pain_points: Json | null
          preferred_price_tier: string | null
          preferred_product_categories: Json | null
          preferred_vendors: Json | null
          price_sensitivity_score: number | null
          profile_last_updated: string | null
          shows_expansion_signals: boolean | null
          technical_sophistication_score: number | null
          total_conversations: number | null
          total_messages: number | null
          total_purchases: number | null
          total_quotes_generated: number | null
          total_revenue: number | null
          typical_order_size_range: Json | null
          user_id: string
        }
        Insert: {
          average_conversation_quality?: number | null
          average_messages_per_conversation?: number | null
          average_quote_value?: number | null
          average_satisfaction_rating?: number | null
          average_time_to_decision_days?: number | null
          brand_preference_strength?: number | null
          competitor_comparison_frequency?: number | null
          competitors_mentioned?: Json | null
          conversion_rate?: number | null
          created_at?: string | null
          decision_speed_score?: number | null
          frequently_discussed_topics?: Json | null
          goals?: Json | null
          id?: string
          is_exploring_security_solutions?: boolean | null
          is_planning_cloud_migration?: boolean | null
          is_ready_for_laptop_refresh?: boolean | null
          is_ready_for_server_upgrade?: boolean | null
          last_conversation_at?: string | null
          most_active_day_of_week?: string | null
          most_active_time_of_day?: string | null
          pain_points?: Json | null
          preferred_price_tier?: string | null
          preferred_product_categories?: Json | null
          preferred_vendors?: Json | null
          price_sensitivity_score?: number | null
          profile_last_updated?: string | null
          shows_expansion_signals?: boolean | null
          technical_sophistication_score?: number | null
          total_conversations?: number | null
          total_messages?: number | null
          total_purchases?: number | null
          total_quotes_generated?: number | null
          total_revenue?: number | null
          typical_order_size_range?: Json | null
          user_id: string
        }
        Update: {
          average_conversation_quality?: number | null
          average_messages_per_conversation?: number | null
          average_quote_value?: number | null
          average_satisfaction_rating?: number | null
          average_time_to_decision_days?: number | null
          brand_preference_strength?: number | null
          competitor_comparison_frequency?: number | null
          competitors_mentioned?: Json | null
          conversion_rate?: number | null
          created_at?: string | null
          decision_speed_score?: number | null
          frequently_discussed_topics?: Json | null
          goals?: Json | null
          id?: string
          is_exploring_security_solutions?: boolean | null
          is_planning_cloud_migration?: boolean | null
          is_ready_for_laptop_refresh?: boolean | null
          is_ready_for_server_upgrade?: boolean | null
          last_conversation_at?: string | null
          most_active_day_of_week?: string | null
          most_active_time_of_day?: string | null
          pain_points?: Json | null
          preferred_price_tier?: string | null
          preferred_product_categories?: Json | null
          preferred_vendors?: Json | null
          price_sensitivity_score?: number | null
          profile_last_updated?: string | null
          shows_expansion_signals?: boolean | null
          technical_sophistication_score?: number | null
          total_conversations?: number | null
          total_messages?: number | null
          total_purchases?: number | null
          total_quotes_generated?: number | null
          total_revenue?: number | null
          typical_order_size_range?: Json | null
          user_id?: string
        }
        Relationships: []
      }
      deal_registrations: {
        Row: {
          agent_id: string | null
          approval_date: string | null
          approval_expected_date: string | null
          approved_at: string | null
          approved_by_vendor_rep: string | null
          arrow_reference: string | null
          auto_submitted: boolean | null
          close_date: string | null
          competitor_info: string | null
          created_at: string | null
          customer_company: string | null
          customer_email: string | null
          customer_name: string | null
          customer_phone: string | null
          deal_number: string | null
          deal_reg_number: string | null
          distributor_name: string | null
          end_customer_name: string | null
          expires_at: string | null
          id: string
          last_retry_at: string | null
          metadata: Json | null
          opportunity_value: number | null
          products: Json | null
          project_description: string | null
          project_id: string | null
          protected_discount_percentage: number | null
          protected_margin: number | null
          protected_price_valid_until: string | null
          quote_id: string | null
          rebate_percentage: number | null
          rejected_at: string | null
          rejection_reason: string | null
          retry_count: number | null
          special_pricing_granted: boolean | null
          status: string | null
          submission_date: string | null
          submission_method: string | null
          submitted_at: string | null
          submitted_by: string | null
          updated_at: string | null
          user_id: string
          vendor: string | null
          vendor_name: string | null
          vendor_notes: string | null
          vendor_reference: string | null
        }
        Insert: {
          agent_id?: string | null
          approval_date?: string | null
          approval_expected_date?: string | null
          approved_at?: string | null
          approved_by_vendor_rep?: string | null
          arrow_reference?: string | null
          auto_submitted?: boolean | null
          close_date?: string | null
          competitor_info?: string | null
          created_at?: string | null
          customer_company?: string | null
          customer_email?: string | null
          customer_name?: string | null
          customer_phone?: string | null
          deal_number?: string | null
          deal_reg_number?: string | null
          distributor_name?: string | null
          end_customer_name?: string | null
          expires_at?: string | null
          id?: string
          last_retry_at?: string | null
          metadata?: Json | null
          opportunity_value?: number | null
          products?: Json | null
          project_description?: string | null
          project_id?: string | null
          protected_discount_percentage?: number | null
          protected_margin?: number | null
          protected_price_valid_until?: string | null
          quote_id?: string | null
          rebate_percentage?: number | null
          rejected_at?: string | null
          rejection_reason?: string | null
          retry_count?: number | null
          special_pricing_granted?: boolean | null
          status?: string | null
          submission_date?: string | null
          submission_method?: string | null
          submitted_at?: string | null
          submitted_by?: string | null
          updated_at?: string | null
          user_id: string
          vendor?: string | null
          vendor_name?: string | null
          vendor_notes?: string | null
          vendor_reference?: string | null
        }
        Update: {
          agent_id?: string | null
          approval_date?: string | null
          approval_expected_date?: string | null
          approved_at?: string | null
          approved_by_vendor_rep?: string | null
          arrow_reference?: string | null
          auto_submitted?: boolean | null
          close_date?: string | null
          competitor_info?: string | null
          created_at?: string | null
          customer_company?: string | null
          customer_email?: string | null
          customer_name?: string | null
          customer_phone?: string | null
          deal_number?: string | null
          deal_reg_number?: string | null
          distributor_name?: string | null
          end_customer_name?: string | null
          expires_at?: string | null
          id?: string
          last_retry_at?: string | null
          metadata?: Json | null
          opportunity_value?: number | null
          products?: Json | null
          project_description?: string | null
          project_id?: string | null
          protected_discount_percentage?: number | null
          protected_margin?: number | null
          protected_price_valid_until?: string | null
          quote_id?: string | null
          rebate_percentage?: number | null
          rejected_at?: string | null
          rejection_reason?: string | null
          retry_count?: number | null
          special_pricing_granted?: boolean | null
          status?: string | null
          submission_date?: string | null
          submission_method?: string | null
          submitted_at?: string | null
          submitted_by?: string | null
          updated_at?: string | null
          user_id?: string
          vendor?: string | null
          vendor_name?: string | null
          vendor_notes?: string | null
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
      distributor_partners: {
        Row: {
          api_auth_type: string
          api_base_url: string
          api_credentials: Json | null
          api_version: string | null
          created_at: string | null
          display_name: string
          distributor_name: string
          id: string
          is_active: boolean | null
          is_primary: boolean | null
          last_sync_at: string | null
          rate_limit_requests_per_day: number | null
          rate_limit_requests_per_hour: number | null
          service_regions: string[] | null
          specializations: string[] | null
          supports_deal_registration: boolean | null
          supports_inventory: boolean | null
          supports_ordering: boolean | null
          supports_pricing: boolean | null
          supports_tracking: boolean | null
          updated_at: string | null
          vendor_partners: string[] | null
        }
        Insert: {
          api_auth_type: string
          api_base_url: string
          api_credentials?: Json | null
          api_version?: string | null
          created_at?: string | null
          display_name: string
          distributor_name: string
          id?: string
          is_active?: boolean | null
          is_primary?: boolean | null
          last_sync_at?: string | null
          rate_limit_requests_per_day?: number | null
          rate_limit_requests_per_hour?: number | null
          service_regions?: string[] | null
          specializations?: string[] | null
          supports_deal_registration?: boolean | null
          supports_inventory?: boolean | null
          supports_ordering?: boolean | null
          supports_pricing?: boolean | null
          supports_tracking?: boolean | null
          updated_at?: string | null
          vendor_partners?: string[] | null
        }
        Update: {
          api_auth_type?: string
          api_base_url?: string
          api_credentials?: Json | null
          api_version?: string | null
          created_at?: string | null
          display_name?: string
          distributor_name?: string
          id?: string
          is_active?: boolean | null
          is_primary?: boolean | null
          last_sync_at?: string | null
          rate_limit_requests_per_day?: number | null
          rate_limit_requests_per_hour?: number | null
          service_regions?: string[] | null
          specializations?: string[] | null
          supports_deal_registration?: boolean | null
          supports_inventory?: boolean | null
          supports_ordering?: boolean | null
          supports_pricing?: boolean | null
          supports_tracking?: boolean | null
          updated_at?: string | null
          vendor_partners?: string[] | null
        }
        Relationships: []
      }
      marketing_opportunity_signals: {
        Row: {
          campaign_created: boolean | null
          conversation_id: string | null
          created_at: string | null
          email_sent: boolean | null
          estimated_timeline: string | null
          expires_at: string | null
          extracted_data: Json | null
          follow_up_scheduled: boolean | null
          id: string
          reviewed_at: string | null
          reviewed_by: string | null
          signal_description: string | null
          signal_status: string | null
          signal_strength: number | null
          signal_type: string
          urgency_level: string | null
          user_id: string
        }
        Insert: {
          campaign_created?: boolean | null
          conversation_id?: string | null
          created_at?: string | null
          email_sent?: boolean | null
          estimated_timeline?: string | null
          expires_at?: string | null
          extracted_data?: Json | null
          follow_up_scheduled?: boolean | null
          id?: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          signal_description?: string | null
          signal_status?: string | null
          signal_strength?: number | null
          signal_type: string
          urgency_level?: string | null
          user_id: string
        }
        Update: {
          campaign_created?: boolean | null
          conversation_id?: string | null
          created_at?: string | null
          email_sent?: boolean | null
          estimated_timeline?: string | null
          expires_at?: string | null
          extracted_data?: Json | null
          follow_up_scheduled?: boolean | null
          id?: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          signal_description?: string | null
          signal_status?: string | null
          signal_strength?: number | null
          signal_type?: string
          urgency_level?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "marketing_opportunity_signals_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "bobo_conversations"
            referencedColumns: ["id"]
          },
        ]
      }
      presales_request_activities: {
        Row: {
          activity_type: string
          created_at: string | null
          description: string | null
          id: string
          metadata: Json | null
          performed_by: string | null
          request_id: string
        }
        Insert: {
          activity_type: string
          created_at?: string | null
          description?: string | null
          id?: string
          metadata?: Json | null
          performed_by?: string | null
          request_id: string
        }
        Update: {
          activity_type?: string
          created_at?: string | null
          description?: string | null
          id?: string
          metadata?: Json | null
          performed_by?: string | null
          request_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "presales_request_activities_request_id_fkey"
            columns: ["request_id"]
            isOneToOne: false
            referencedRelation: "presales_requests"
            referencedColumns: ["id"]
          },
        ]
      }
      presales_requests: {
        Row: {
          assigned_at: string | null
          assigned_to: string | null
          attachments: Json | null
          best_time_to_reach: string | null
          company: string
          created_at: string
          description: string
          email: string
          estimated_deal_value: number | null
          first_response_at: string | null
          id: string
          name: string
          phone: string | null
          preferred_contact_method: string
          priority: string | null
          project_id: string | null
          request_number: string
          resolved_at: string | null
          response_time_minutes: number | null
          sla_response_due_at: string | null
          source_page: string | null
          status: string
          timezone: string | null
          updated_at: string
          user_id: string | null
          wizard_context: Json | null
        }
        Insert: {
          assigned_at?: string | null
          assigned_to?: string | null
          attachments?: Json | null
          best_time_to_reach?: string | null
          company: string
          created_at?: string
          description: string
          email: string
          estimated_deal_value?: number | null
          first_response_at?: string | null
          id?: string
          name: string
          phone?: string | null
          preferred_contact_method: string
          priority?: string | null
          project_id?: string | null
          request_number: string
          resolved_at?: string | null
          response_time_minutes?: number | null
          sla_response_due_at?: string | null
          source_page?: string | null
          status?: string
          timezone?: string | null
          updated_at?: string
          user_id?: string | null
          wizard_context?: Json | null
        }
        Update: {
          assigned_at?: string | null
          assigned_to?: string | null
          attachments?: Json | null
          best_time_to_reach?: string | null
          company?: string
          created_at?: string
          description?: string
          email?: string
          estimated_deal_value?: number | null
          first_response_at?: string | null
          id?: string
          name?: string
          phone?: string | null
          preferred_contact_method?: string
          priority?: string | null
          project_id?: string | null
          request_number?: string
          resolved_at?: string | null
          response_time_minutes?: number | null
          sla_response_due_at?: string | null
          source_page?: string | null
          status?: string
          timezone?: string | null
          updated_at?: string
          user_id?: string | null
          wizard_context?: Json | null
        }
        Relationships: [
          {
            foreignKeyName: "presales_requests_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      pricing_cache: {
        Row: {
          available_quantity: number | null
          cached_at: string | null
          category: string | null
          distributor_cost: number | null
          distributor_name: string
          expires_at: string | null
          id: string
          in_stock: boolean | null
          last_verified_at: string | null
          lead_time_days: number | null
          manufacturer_part_number: string | null
          msrp: number | null
          product_description: string | null
          product_name: string | null
          product_sku: string
          promotional_pricing: Json | null
          shipping_weight: number | null
          unit_price: number
          upc_code: string | null
          vendor_name: string | null
          volume_discounts: Json | null
        }
        Insert: {
          available_quantity?: number | null
          cached_at?: string | null
          category?: string | null
          distributor_cost?: number | null
          distributor_name: string
          expires_at?: string | null
          id?: string
          in_stock?: boolean | null
          last_verified_at?: string | null
          lead_time_days?: number | null
          manufacturer_part_number?: string | null
          msrp?: number | null
          product_description?: string | null
          product_name?: string | null
          product_sku: string
          promotional_pricing?: Json | null
          shipping_weight?: number | null
          unit_price: number
          upc_code?: string | null
          vendor_name?: string | null
          volume_discounts?: Json | null
        }
        Update: {
          available_quantity?: number | null
          cached_at?: string | null
          category?: string | null
          distributor_cost?: number | null
          distributor_name?: string
          expires_at?: string | null
          id?: string
          in_stock?: boolean | null
          last_verified_at?: string | null
          lead_time_days?: number | null
          manufacturer_part_number?: string | null
          msrp?: number | null
          product_description?: string | null
          product_name?: string | null
          product_sku?: string
          promotional_pricing?: Json | null
          shipping_weight?: number | null
          unit_price?: number
          upc_code?: string | null
          vendor_name?: string | null
          volume_discounts?: Json | null
        }
        Relationships: []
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
      quote_conversation_links: {
        Row: {
          continued_at: string | null
          conversation_id: string
          created_at: string | null
          generated_at: string | null
          id: string
          quote_id: string
          user_continued: boolean | null
        }
        Insert: {
          continued_at?: string | null
          conversation_id: string
          created_at?: string | null
          generated_at?: string | null
          id?: string
          quote_id: string
          user_continued?: boolean | null
        }
        Update: {
          continued_at?: string | null
          conversation_id?: string
          created_at?: string | null
          generated_at?: string | null
          id?: string
          quote_id?: string
          user_continued?: boolean | null
        }
        Relationships: [
          {
            foreignKeyName: "quote_conversation_links_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "conversations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "quote_conversation_links_quote_id_fkey"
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
      rebate_tracking: {
        Row: {
          created_at: string | null
          distributor_name: string | null
          expected_payment_date: string | null
          id: string
          paid_at: string | null
          payment_amount: number | null
          payment_reference: string | null
          qualification_criteria: Json | null
          qualified_at: string | null
          quote_id: string | null
          rebate_amount: number | null
          rebate_percentage: number | null
          rebate_type: string | null
          status: string | null
          updated_at: string | null
          user_id: string
          vendor_name: string | null
        }
        Insert: {
          created_at?: string | null
          distributor_name?: string | null
          expected_payment_date?: string | null
          id?: string
          paid_at?: string | null
          payment_amount?: number | null
          payment_reference?: string | null
          qualification_criteria?: Json | null
          qualified_at?: string | null
          quote_id?: string | null
          rebate_amount?: number | null
          rebate_percentage?: number | null
          rebate_type?: string | null
          status?: string | null
          updated_at?: string | null
          user_id: string
          vendor_name?: string | null
        }
        Update: {
          created_at?: string | null
          distributor_name?: string | null
          expected_payment_date?: string | null
          id?: string
          paid_at?: string | null
          payment_amount?: number | null
          payment_reference?: string | null
          qualification_criteria?: Json | null
          qualified_at?: string | null
          quote_id?: string | null
          rebate_amount?: number | null
          rebate_percentage?: number | null
          rebate_type?: string | null
          status?: string | null
          updated_at?: string | null
          user_id?: string
          vendor_name?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "rebate_tracking_quote_id_fkey"
            columns: ["quote_id"]
            isOneToOne: false
            referencedRelation: "quotes"
            referencedColumns: ["id"]
          },
        ]
      }
      resource_views: {
        Row: {
          completed_view: boolean | null
          conversation_id: string | null
          device_type: string | null
          downloaded: boolean | null
          id: string
          pages_viewed: number | null
          quote_id: string | null
          resource_id: string | null
          session_id: string | null
          time_spent_seconds: number | null
          user_id: string | null
          viewed_at: string | null
          viewed_from: string | null
        }
        Insert: {
          completed_view?: boolean | null
          conversation_id?: string | null
          device_type?: string | null
          downloaded?: boolean | null
          id?: string
          pages_viewed?: number | null
          quote_id?: string | null
          resource_id?: string | null
          session_id?: string | null
          time_spent_seconds?: number | null
          user_id?: string | null
          viewed_at?: string | null
          viewed_from?: string | null
        }
        Update: {
          completed_view?: boolean | null
          conversation_id?: string | null
          device_type?: string | null
          downloaded?: boolean | null
          id?: string
          pages_viewed?: number | null
          quote_id?: string | null
          resource_id?: string | null
          session_id?: string | null
          time_spent_seconds?: number | null
          user_id?: string | null
          viewed_at?: string | null
          viewed_from?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "resource_views_resource_id_fkey"
            columns: ["resource_id"]
            isOneToOne: false
            referencedRelation: "vendor_resources"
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
      user_roles: {
        Row: {
          created_at: string | null
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          created_at?: string | null
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string | null
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      vendor_partners: {
        Row: {
          account_manager_email: string | null
          account_manager_name: string | null
          created_at: string | null
          deal_reg_api_available: boolean | null
          deal_reg_approval_sla_hours: number | null
          deal_reg_portal_url: string | null
          display_name: string
          id: string
          is_active: boolean | null
          is_partner: boolean | null
          mdf_available: boolean | null
          mdf_percentage: number | null
          partner_since: string | null
          partner_tier: string | null
          primary_distributor: string | null
          product_categories: string[] | null
          rebate_programs: Json | null
          requires_deal_registration: boolean | null
          special_pricing_available: boolean | null
          standard_margin_percentage: number | null
          updated_at: string | null
          vendor_code: string | null
          vendor_name: string
          volume_discount_tiers: Json | null
        }
        Insert: {
          account_manager_email?: string | null
          account_manager_name?: string | null
          created_at?: string | null
          deal_reg_api_available?: boolean | null
          deal_reg_approval_sla_hours?: number | null
          deal_reg_portal_url?: string | null
          display_name: string
          id?: string
          is_active?: boolean | null
          is_partner?: boolean | null
          mdf_available?: boolean | null
          mdf_percentage?: number | null
          partner_since?: string | null
          partner_tier?: string | null
          primary_distributor?: string | null
          product_categories?: string[] | null
          rebate_programs?: Json | null
          requires_deal_registration?: boolean | null
          special_pricing_available?: boolean | null
          standard_margin_percentage?: number | null
          updated_at?: string | null
          vendor_code?: string | null
          vendor_name: string
          volume_discount_tiers?: Json | null
        }
        Update: {
          account_manager_email?: string | null
          account_manager_name?: string | null
          created_at?: string | null
          deal_reg_api_available?: boolean | null
          deal_reg_approval_sla_hours?: number | null
          deal_reg_portal_url?: string | null
          display_name?: string
          id?: string
          is_active?: boolean | null
          is_partner?: boolean | null
          mdf_available?: boolean | null
          mdf_percentage?: number | null
          partner_since?: string | null
          partner_tier?: string | null
          primary_distributor?: string | null
          product_categories?: string[] | null
          rebate_programs?: Json | null
          requires_deal_registration?: boolean | null
          special_pricing_available?: boolean | null
          standard_margin_percentage?: number | null
          updated_at?: string | null
          vendor_code?: string | null
          vendor_name?: string
          volume_discount_tiers?: Json | null
        }
        Relationships: []
      }
      vendor_resources: {
        Row: {
          ai_keywords_extracted: boolean | null
          ai_processed: boolean | null
          ai_summary_generated: boolean | null
          audience: string[] | null
          created_at: string | null
          description: string | null
          display_order: number | null
          download_count: number | null
          external_url: string | null
          file_size_bytes: number | null
          file_type: string | null
          file_url: string | null
          id: string
          industries: string[] | null
          is_active: boolean | null
          is_featured: boolean | null
          is_public: boolean | null
          key_points: string[] | null
          keywords: string[] | null
          language: string | null
          last_viewed_at: string | null
          page_count: number | null
          product_categories: string[] | null
          product_names: string[] | null
          product_skus: string[] | null
          publish_date: string | null
          quality_rating: number | null
          requires_partner_access: boolean | null
          requires_registration: boolean | null
          resource_name: string
          resource_slug: string
          resource_type: string
          searchable_content: string | null
          summary: string | null
          thumbnail_url: string | null
          title: string
          topics: string[] | null
          updated_at: string | null
          uploaded_by: string | null
          use_cases: string[] | null
          vendor_id: string | null
          version: string | null
          view_count: number | null
        }
        Insert: {
          ai_keywords_extracted?: boolean | null
          ai_processed?: boolean | null
          ai_summary_generated?: boolean | null
          audience?: string[] | null
          created_at?: string | null
          description?: string | null
          display_order?: number | null
          download_count?: number | null
          external_url?: string | null
          file_size_bytes?: number | null
          file_type?: string | null
          file_url?: string | null
          id?: string
          industries?: string[] | null
          is_active?: boolean | null
          is_featured?: boolean | null
          is_public?: boolean | null
          key_points?: string[] | null
          keywords?: string[] | null
          language?: string | null
          last_viewed_at?: string | null
          page_count?: number | null
          product_categories?: string[] | null
          product_names?: string[] | null
          product_skus?: string[] | null
          publish_date?: string | null
          quality_rating?: number | null
          requires_partner_access?: boolean | null
          requires_registration?: boolean | null
          resource_name: string
          resource_slug: string
          resource_type: string
          searchable_content?: string | null
          summary?: string | null
          thumbnail_url?: string | null
          title: string
          topics?: string[] | null
          updated_at?: string | null
          uploaded_by?: string | null
          use_cases?: string[] | null
          vendor_id?: string | null
          version?: string | null
          view_count?: number | null
        }
        Update: {
          ai_keywords_extracted?: boolean | null
          ai_processed?: boolean | null
          ai_summary_generated?: boolean | null
          audience?: string[] | null
          created_at?: string | null
          description?: string | null
          display_order?: number | null
          download_count?: number | null
          external_url?: string | null
          file_size_bytes?: number | null
          file_type?: string | null
          file_url?: string | null
          id?: string
          industries?: string[] | null
          is_active?: boolean | null
          is_featured?: boolean | null
          is_public?: boolean | null
          key_points?: string[] | null
          keywords?: string[] | null
          language?: string | null
          last_viewed_at?: string | null
          page_count?: number | null
          product_categories?: string[] | null
          product_names?: string[] | null
          product_skus?: string[] | null
          publish_date?: string | null
          quality_rating?: number | null
          requires_partner_access?: boolean | null
          requires_registration?: boolean | null
          resource_name?: string
          resource_slug?: string
          resource_type?: string
          searchable_content?: string | null
          summary?: string | null
          thumbnail_url?: string | null
          title?: string
          topics?: string[] | null
          updated_at?: string | null
          uploaded_by?: string | null
          use_cases?: string[] | null
          vendor_id?: string | null
          version?: string | null
          view_count?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "vendor_resources_vendor_id_fkey"
            columns: ["vendor_id"]
            isOneToOne: false
            referencedRelation: "vendors"
            referencedColumns: ["id"]
          },
        ]
      }
      vendors: {
        Row: {
          account_manager_email: string | null
          account_manager_name: string | null
          created_at: string | null
          deal_registration_available: boolean | null
          default_margin: number | null
          description: string | null
          display_name: string
          display_order: number | null
          distributor_partners: string[] | null
          featured: boolean | null
          id: string
          is_active: boolean | null
          is_partner: boolean | null
          logo_url: string | null
          notes: string | null
          partner_portal_url: string | null
          partner_since: string | null
          partner_tier: string | null
          primary_category: string | null
          support_url: string | null
          tags: string[] | null
          updated_at: string | null
          vendor_name: string
          vendor_slug: string
          vendor_type: string[] | null
          website_url: string | null
        }
        Insert: {
          account_manager_email?: string | null
          account_manager_name?: string | null
          created_at?: string | null
          deal_registration_available?: boolean | null
          default_margin?: number | null
          description?: string | null
          display_name: string
          display_order?: number | null
          distributor_partners?: string[] | null
          featured?: boolean | null
          id?: string
          is_active?: boolean | null
          is_partner?: boolean | null
          logo_url?: string | null
          notes?: string | null
          partner_portal_url?: string | null
          partner_since?: string | null
          partner_tier?: string | null
          primary_category?: string | null
          support_url?: string | null
          tags?: string[] | null
          updated_at?: string | null
          vendor_name: string
          vendor_slug: string
          vendor_type?: string[] | null
          website_url?: string | null
        }
        Update: {
          account_manager_email?: string | null
          account_manager_name?: string | null
          created_at?: string | null
          deal_registration_available?: boolean | null
          default_margin?: number | null
          description?: string | null
          display_name?: string
          display_order?: number | null
          distributor_partners?: string[] | null
          featured?: boolean | null
          id?: string
          is_active?: boolean | null
          is_partner?: boolean | null
          logo_url?: string | null
          notes?: string | null
          partner_portal_url?: string | null
          partner_since?: string | null
          partner_tier?: string | null
          primary_category?: string | null
          support_url?: string | null
          tags?: string[] | null
          updated_at?: string | null
          vendor_name?: string
          vendor_slug?: string
          vendor_type?: string[] | null
          website_url?: string | null
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      calculate_sla_due_date: { Args: { created: string }; Returns: string }
      cleanup_old_versions: {
        Args: { p_business_case_id: string }
        Returns: undefined
      }
      get_next_version_number: {
        Args: { p_business_case_id: string }
        Returns: number
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      set_current_version: {
        Args: { p_version_id: string }
        Returns: undefined
      }
    }
    Enums: {
      app_role: "admin" | "moderator" | "user"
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
    Enums: {
      app_role: ["admin", "moderator", "user"],
    },
  },
} as const
