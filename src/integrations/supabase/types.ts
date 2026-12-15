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
    PostgrestVersion: "17.1"
  }
  public: {
    Tables: {
      evaluation_history: {
        Row: {
          action: string
          comment: string | null
          created_at: string
          evaluation_id: string
          id: string
          new_verdict: string | null
          previous_verdict: string | null
          reviewer_name: string | null
        }
        ComputedFields: never
        Insert: {
          action: string
          comment?: string | null
          created_at?: string
          evaluation_id: string
          id?: string
          new_verdict?: string | null
          previous_verdict?: string | null
          reviewer_name?: string | null
        }
        Update: {
          action?: string
          comment?: string | null
          created_at?: string
          evaluation_id?: string
          id?: string
          new_verdict?: string | null
          previous_verdict?: string | null
          reviewer_name?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "evaluation_history_evaluation_id_fkey"
            columns: ["evaluation_id"]
            isOneToOne: false
            referencedRelation: "evaluations"
            referencedColumns: ["id"]
          },
        ]
      }
      evaluations: {
        Row: {
          article_title: string | null
          authors: string | null
          claim: string
          confidence: number | null
          created_at: string
          excerpt: string | null
          human_verdict: string | null
          id: string
          journal: string | null
          population: string | null
          product_match: string | null
          product_match_note: string | null
          product_name: string
          publication_status: string | null
          publication_year: number | null
          rationale: string | null
          reference: string
          reference_found: boolean | null
          reference_match: string | null
          retraction_date: string | null
          retraction_note: string | null
          reviewer_comments: string | null
          sample_size: string | null
          status: string
          study_setting: string | null
          study_summary: string | null
          study_type: string | null
          validated_at: string | null
          vendor_name: string
          verdict: string | null
        }
        ComputedFields: never
        Insert: {
          article_title?: string | null
          authors?: string | null
          claim: string
          confidence?: number | null
          created_at?: string
          excerpt?: string | null
          human_verdict?: string | null
          id?: string
          journal?: string | null
          population?: string | null
          product_match?: string | null
          product_match_note?: string | null
          product_name: string
          publication_status?: string | null
          publication_year?: number | null
          rationale?: string | null
          reference: string
          reference_found?: boolean | null
          reference_match?: string | null
          retraction_date?: string | null
          retraction_note?: string | null
          reviewer_comments?: string | null
          sample_size?: string | null
          status?: string
          study_setting?: string | null
          study_summary?: string | null
          study_type?: string | null
          validated_at?: string | null
          vendor_name: string
          verdict?: string | null
        }
        Update: {
          article_title?: string | null
          authors?: string | null
          claim?: string
          confidence?: number | null
          created_at?: string
          excerpt?: string | null
          human_verdict?: string | null
          id?: string
          journal?: string | null
          population?: string | null
          product_match?: string | null
          product_match_note?: string | null
          product_name?: string
          publication_status?: string | null
          publication_year?: number | null
          rationale?: string | null
          reference?: string
          reference_found?: boolean | null
          reference_match?: string | null
          retraction_date?: string | null
          retraction_note?: string | null
          reviewer_comments?: string | null
          sample_size?: string | null
          status?: string
          study_setting?: string | null
          study_summary?: string | null
          study_type?: string | null
          validated_at?: string | null
          vendor_name?: string
          verdict?: string | null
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
    Enums: {},
  },
} as const
