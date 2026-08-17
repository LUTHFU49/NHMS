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
    PostgrestVersion: "14.5"
  }
  public: {
    Tables: {
      audit_logs: {
        Row: {
          action: string
          actor_id: string | null
          created_at: string
          entity_id: string | null
          entity_type: string
          id: string
          ip_address: string | null
          new_value: Json | null
          previous: Json | null
        }
        Insert: {
          action: string
          actor_id?: string | null
          created_at?: string
          entity_id?: string | null
          entity_type: string
          id?: string
          ip_address?: string | null
          new_value?: Json | null
          previous?: Json | null
        }
        Update: {
          action?: string
          actor_id?: string | null
          created_at?: string
          entity_id?: string | null
          entity_type?: string
          id?: string
          ip_address?: string | null
          new_value?: Json | null
          previous?: Json | null
        }
        Relationships: []
      }
      bookings: {
        Row: {
          contact_phone: string
          created_at: string
          hunter_id: string | null
          id: string
          message: string | null
          property_id: string
          requester_id: string
          scheduled_at: string | null
          status: Database["public"]["Enums"]["booking_status"]
          updated_at: string
        }
        Insert: {
          contact_phone: string
          created_at?: string
          hunter_id?: string | null
          id?: string
          message?: string | null
          property_id: string
          requester_id: string
          scheduled_at?: string | null
          status?: Database["public"]["Enums"]["booking_status"]
          updated_at?: string
        }
        Update: {
          contact_phone?: string
          created_at?: string
          hunter_id?: string | null
          id?: string
          message?: string | null
          property_id?: string
          requester_id?: string
          scheduled_at?: string | null
          status?: Database["public"]["Enums"]["booking_status"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "bookings_property_id_fkey"
            columns: ["property_id"]
            isOneToOne: false
            referencedRelation: "properties"
            referencedColumns: ["id"]
          },
        ]
      }
      estates: {
        Row: {
          center_lat: number | null
          center_lng: number | null
          county: string
          created_at: string
          description: string | null
          id: string
          is_active: boolean
          name: string
          slug: string
        }
        Insert: {
          center_lat?: number | null
          center_lng?: number | null
          county?: string
          created_at?: string
          description?: string | null
          id?: string
          is_active?: boolean
          name: string
          slug: string
        }
        Update: {
          center_lat?: number | null
          center_lng?: number | null
          county?: string
          created_at?: string
          description?: string | null
          id?: string
          is_active?: boolean
          name?: string
          slug?: string
        }
        Relationships: []
      }
      favorites: {
        Row: {
          created_at: string
          id: string
          property_id: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          property_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          property_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "favorites_property_id_fkey"
            columns: ["property_id"]
            isOneToOne: false
            referencedRelation: "properties"
            referencedColumns: ["id"]
          },
        ]
      }
      house_hunters: {
        Row: {
          active: boolean
          commission_rate: number
          created_at: string
          id: string
          region: string | null
          user_id: string
        }
        Insert: {
          active?: boolean
          commission_rate?: number
          created_at?: string
          id?: string
          region?: string | null
          user_id: string
        }
        Update: {
          active?: boolean
          commission_rate?: number
          created_at?: string
          id?: string
          region?: string | null
          user_id?: string
        }
        Relationships: []
      }
      landlords: {
        Row: {
          business_name: string | null
          created_at: string
          id: string
          id_number: string | null
          kra_pin: string | null
          payout_phone: string | null
          updated_at: string
          user_id: string
          verified: boolean
        }
        Insert: {
          business_name?: string | null
          created_at?: string
          id?: string
          id_number?: string | null
          kra_pin?: string | null
          payout_phone?: string | null
          updated_at?: string
          user_id: string
          verified?: boolean
        }
        Update: {
          business_name?: string | null
          created_at?: string
          id?: string
          id_number?: string | null
          kra_pin?: string | null
          payout_phone?: string | null
          updated_at?: string
          user_id?: string
          verified?: boolean
        }
        Relationships: []
      }
      notifications: {
        Row: {
          body: string | null
          created_at: string
          id: string
          kind: string
          link: string | null
          read_at: string | null
          title: string
          user_id: string
        }
        Insert: {
          body?: string | null
          created_at?: string
          id?: string
          kind?: string
          link?: string | null
          read_at?: string | null
          title: string
          user_id: string
        }
        Update: {
          body?: string | null
          created_at?: string
          id?: string
          kind?: string
          link?: string | null
          read_at?: string | null
          title?: string
          user_id?: string
        }
        Relationships: []
      }
      payments: {
        Row: {
          amount_kes: number
          booking_id: string | null
          created_at: string
          failure_reason: string | null
          id: string
          method: string
          phone: string
          property_id: string | null
          provider_ref: string | null
          purpose: string
          receipt_number: string | null
          status: Database["public"]["Enums"]["payment_status"]
          updated_at: string
          user_id: string
        }
        Insert: {
          amount_kes: number
          booking_id?: string | null
          created_at?: string
          failure_reason?: string | null
          id?: string
          method?: string
          phone: string
          property_id?: string | null
          provider_ref?: string | null
          purpose?: string
          receipt_number?: string | null
          status?: Database["public"]["Enums"]["payment_status"]
          updated_at?: string
          user_id: string
        }
        Update: {
          amount_kes?: number
          booking_id?: string | null
          created_at?: string
          failure_reason?: string | null
          id?: string
          method?: string
          phone?: string
          property_id?: string | null
          provider_ref?: string | null
          purpose?: string
          receipt_number?: string | null
          status?: Database["public"]["Enums"]["payment_status"]
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "payments_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: false
            referencedRelation: "bookings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payments_property_id_fkey"
            columns: ["property_id"]
            isOneToOne: false
            referencedRelation: "properties"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          avatar_url: string | null
          created_at: string
          full_name: string
          id: string
          phone: string | null
          updated_at: string
          account_status: string
          status_reason: string | null
          status_changed_at: string | null
        }
        Insert: {
          avatar_url?: string | null
          created_at?: string
          full_name?: string
          id: string
          phone?: string | null
          updated_at?: string
          account_status?: string
          status_reason?: string | null
          status_changed_at?: string | null
        }
        Update: {
          avatar_url?: string | null
          created_at?: string
          full_name?: string
          id?: string
          phone?: string | null
          updated_at?: string
          account_status?: string
          status_reason?: string | null
          status_changed_at?: string | null
        }
        Relationships: []
      }
      properties: {
        Row: {
          bathrooms: number
          bedrooms: number
          cover_image_url: string | null
          created_at: string
          deleted_at: string | null
          deposit_kes: number
          description: string | null
          estate_id: string
          has_electricity: boolean
          has_internet: boolean
          has_parking: boolean
          house_code: string
          house_number: string | null
          house_type: Database["public"]["Enums"]["house_type"]
          id: string
          landlord_id: string
          lat: number | null
          lng: number | null
          rent_kes: number
          security_features: string[]
          service_charge_kes: number
          status: Database["public"]["Enums"]["property_status"]
          title: string
          updated_at: string
          verification_status: Database["public"]["Enums"]["verification_status"]
          verified_at: string | null
          verified_by: string | null
          video_url: string | null
          water_reliability: number
        }
        Insert: {
          bathrooms?: number
          bedrooms?: number
          cover_image_url?: string | null
          created_at?: string
          deleted_at?: string | null
          deposit_kes?: number
          description?: string | null
          estate_id: string
          has_electricity?: boolean
          has_internet?: boolean
          has_parking?: boolean
          house_code: string
          house_number?: string | null
          house_type: Database["public"]["Enums"]["house_type"]
          id?: string
          landlord_id: string
          lat?: number | null
          lng?: number | null
          rent_kes: number
          security_features?: string[]
          service_charge_kes?: number
          status?: Database["public"]["Enums"]["property_status"]
          title: string
          updated_at?: string
          verification_status?: Database["public"]["Enums"]["verification_status"]
          verified_at?: string | null
          verified_by?: string | null
          video_url?: string | null
          water_reliability?: number
        }
        Update: {
          bathrooms?: number
          bedrooms?: number
          cover_image_url?: string | null
          created_at?: string
          deleted_at?: string | null
          deposit_kes?: number
          description?: string | null
          estate_id?: string
          has_electricity?: boolean
          has_internet?: boolean
          has_parking?: boolean
          house_code?: string
          house_number?: string | null
          house_type?: Database["public"]["Enums"]["house_type"]
          id?: string
          landlord_id?: string
          lat?: number | null
          lng?: number | null
          rent_kes?: number
          security_features?: string[]
          service_charge_kes?: number
          status?: Database["public"]["Enums"]["property_status"]
          title?: string
          updated_at?: string
          verification_status?: Database["public"]["Enums"]["verification_status"]
          verified_at?: string | null
          verified_by?: string | null
          video_url?: string | null
          water_reliability?: number
        }
        Relationships: [
          {
            foreignKeyName: "properties_estate_id_fkey"
            columns: ["estate_id"]
            isOneToOne: false
            referencedRelation: "estates"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "properties_landlord_id_fkey"
            columns: ["landlord_id"]
            isOneToOne: false
            referencedRelation: "landlords"
            referencedColumns: ["id"]
          },
        ]
      }
      property_images: {
        Row: {
          caption: string | null
          created_at: string
          id: string
          property_id: string
          sort_order: number
          url: string
        }
        Insert: {
          caption?: string | null
          created_at?: string
          id?: string
          property_id: string
          sort_order?: number
          url: string
        }
        Update: {
          caption?: string | null
          created_at?: string
          id?: string
          property_id?: string
          sort_order?: number
          url?: string
        }
        Relationships: [
          {
            foreignKeyName: "property_images_property_id_fkey"
            columns: ["property_id"]
            isOneToOne: false
            referencedRelation: "properties"
            referencedColumns: ["id"]
          },
        ]
      }
      saved_searches: {
        Row: {
          alerts_enabled: boolean
          created_at: string
          criteria: Json
          id: string
          last_alerted_at: string | null
          name: string
          updated_at: string
          user_id: string
        }
        Insert: {
          alerts_enabled?: boolean
          created_at?: string
          criteria?: Json
          id?: string
          last_alerted_at?: string | null
          name: string
          updated_at?: string
          user_id: string
        }
        Update: {
          alerts_enabled?: boolean
          created_at?: string
          criteria?: Json
          id?: string
          last_alerted_at?: string | null
          name?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      verifications: {
        Row: {
          created_at: string
          id: string
          inspected_at: string
          inspector_id: string
          notes: string | null
          photos: string[]
          property_id: string
          status: Database["public"]["Enums"]["verification_status"]
        }
        Insert: {
          created_at?: string
          id?: string
          inspected_at?: string
          inspector_id: string
          notes?: string | null
          photos?: string[]
          property_id: string
          status: Database["public"]["Enums"]["verification_status"]
        }
        Update: {
          created_at?: string
          id?: string
          inspected_at?: string
          inspector_id?: string
          notes?: string | null
          photos?: string[]
          property_id?: string
          status?: Database["public"]["Enums"]["verification_status"]
        }
        Relationships: [
          {
            foreignKeyName: "verifications_property_id_fkey"
            columns: ["property_id"]
            isOneToOne: false
            referencedRelation: "properties"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_admin: { Args: { _user_id: string }; Returns: boolean }
      admin_set_account_status: { Args: { target_user_id: string; new_status: string; reason?: string | null }; Returns: boolean }
      request_property_viewing: { Args: { p_property_id: string; p_contact_phone: string; p_message?: string | null; p_scheduled_at?: string | null }; Returns: string }
      landlord_update_booking_status: { Args: { p_booking_id: string; p_new_status: Database["public"]["Enums"]["booking_status"] }; Returns: boolean }
      admin_set_landlord_verification: { Args: { p_landlord_id: string; p_verified: boolean }; Returns: boolean }
      admin_set_property_verification: { Args: { p_property_id: string; p_approve: boolean; p_notes?: string | null }; Returns: boolean }
    }
    Enums: {
      app_role:
        | "super_admin"
        | "regional_admin"
        | "landlord"
        | "house_hunter"
        | "tenant"
        | "auditor"
      booking_status:
        | "requested"
        | "approved"
        | "cancelled"
        | "completed"
        | "no_show"
      house_type:
        | "bedsitter"
        | "single_room"
        | "studio"
        | "one_bedroom"
        | "two_bedroom"
        | "three_bedroom"
        | "four_bedroom_plus"
        | "maisonette"
        | "bungalow"
        | "other"
      payment_status:
        | "pending"
        | "completed"
        | "failed"
        | "refunded"
        | "cancelled"
      property_status:
        | "draft"
        | "pending_verification"
        | "available"
        | "occupied"
        | "archived"
      verification_status: "unverified" | "pending" | "verified" | "rejected"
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
      app_role: [
        "super_admin",
        "regional_admin",
        "landlord",
        "house_hunter",
        "tenant",
        "auditor",
      ],
      booking_status: [
        "requested",
        "approved",
        "cancelled",
        "completed",
        "no_show",
      ],
      house_type: [
        "bedsitter",
        "single_room",
        "studio",
        "one_bedroom",
        "two_bedroom",
        "three_bedroom",
        "four_bedroom_plus",
        "maisonette",
        "bungalow",
        "other",
      ],
      payment_status: [
        "pending",
        "completed",
        "failed",
        "refunded",
        "cancelled",
      ],
      property_status: [
        "draft",
        "pending_verification",
        "available",
        "occupied",
        "archived",
      ],
      verification_status: ["unverified", "pending", "verified", "rejected"],
    },
  },
} as const
