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
    PostgrestVersion: "14.15"
  }
  public: {
    Tables: {
      sap_api_configs: {
        Row: {
          auth_type: string
          base_url: string
          body_root_key: string
          body_template: string
          connection_mode: string
          connection_mode_password: string
          connection_mode_url: string
          created_at: string
          description: string
          endpoint_path: string
          fields: NonNullable<Json>
          id: string
          method: string
          module: string
          name: string
          password: string
          response_preview: string
          sap_client: string
          status: string
          system: string
          test_request_body: string
          timeout: string
          updated_at: string
          username: string
        }
        ComputedFields: never
        Insert: {
          auth_type?: string
          base_url?: string
          body_root_key?: string
          body_template?: string
          connection_mode?: string
          connection_mode_password?: string
          connection_mode_url?: string
          created_at?: string
          description?: string
          endpoint_path?: string
          fields?: NonNullable<Json>
          id?: string
          method?: string
          module?: string
          name?: string
          password?: string
          response_preview?: string
          sap_client?: string
          status?: string
          system?: string
          test_request_body?: string
          timeout?: string
          updated_at?: string
          username?: string
        }
        Update: {
          auth_type?: string
          base_url?: string
          body_root_key?: string
          body_template?: string
          connection_mode?: string
          connection_mode_password?: string
          connection_mode_url?: string
          created_at?: string
          description?: string
          endpoint_path?: string
          fields?: NonNullable<Json>
          id?: string
          method?: string
          module?: string
          name?: string
          password?: string
          response_preview?: string
          sap_client?: string
          status?: string
          system?: string
          test_request_body?: string
          timeout?: string
          updated_at?: string
          username?: string
        }
        Relationships: []
      }
      sap_api_configs_dedup_backup: {
        Row: {
          auth_type: string
          base_url: string
          body_root_key: string
          body_template: string
          connection_mode: string
          connection_mode_password: string
          connection_mode_url: string
          created_at: string
          description: string
          endpoint_path: string
          fields: NonNullable<Json>
          id: string
          kept_id: string | null
          method: string
          module: string
          name: string
          password: string
          response_preview: string
          sap_client: string
          status: string
          system: string
          test_request_body: string
          timeout: string
          updated_at: string
          username: string
        }
        ComputedFields: never
        Insert: {
          auth_type?: string
          base_url?: string
          body_root_key?: string
          body_template?: string
          connection_mode?: string
          connection_mode_password?: string
          connection_mode_url?: string
          created_at?: string
          description?: string
          endpoint_path?: string
          fields?: NonNullable<Json>
          id?: string
          kept_id?: string | null
          method?: string
          module?: string
          name?: string
          password?: string
          response_preview?: string
          sap_client?: string
          status?: string
          system?: string
          test_request_body?: string
          timeout?: string
          updated_at?: string
          username?: string
        }
        Update: {
          auth_type?: string
          base_url?: string
          body_root_key?: string
          body_template?: string
          connection_mode?: string
          connection_mode_password?: string
          connection_mode_url?: string
          created_at?: string
          description?: string
          endpoint_path?: string
          fields?: NonNullable<Json>
          id?: string
          kept_id?: string | null
          method?: string
          module?: string
          name?: string
          password?: string
          response_preview?: string
          sap_client?: string
          status?: string
          system?: string
          test_request_body?: string
          timeout?: string
          updated_at?: string
          username?: string
        }
        Relationships: []
      }
      sap_config_releases: {
        Row: {
          applied_at: string
          applied_by: string | null
          generated_at: string
          id: string
          inserted_count: number
          origin: string
          release_id: string
          source: string
          updated_count: number
        }
        ComputedFields: never
        Insert: {
          applied_at?: string
          applied_by?: string | null
          generated_at: string
          id?: string
          inserted_count?: number
          origin?: string
          release_id: string
          source?: string
          updated_count?: number
        }
        Update: {
          applied_at?: string
          applied_by?: string | null
          generated_at?: string
          id?: string
          inserted_count?: number
          origin?: string
          release_id?: string
          source?: string
          updated_count?: number
        }
        Relationships: []
      }
      sap_middleware_settings: {
        Row: {
          connection_mode: string
          created_at: string
          deployment_mode: string
          id: string
          middleware_port: string
          middleware_url: string
          proxy_secret: string
          timeout: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          connection_mode?: string
          created_at?: string
          deployment_mode?: string
          id?: string
          middleware_port?: string
          middleware_url?: string
          proxy_secret?: string
          timeout?: string
          updated_at?: string
        }
        Update: {
          connection_mode?: string
          created_at?: string
          deployment_mode?: string
          id?: string
          middleware_port?: string
          middleware_url?: string
          proxy_secret?: string
          timeout?: string
          updated_at?: string
        }
        Relationships: []
      }
      sap_systems: {
        Row: {
          base_url: string
          created_at: string
          description: string
          environment: string
          id: string
          is_active: boolean
          name: string
          password: string
          sap_client: string
          updated_at: string
          username: string
        }
        ComputedFields: never
        Insert: {
          base_url?: string
          created_at?: string
          description?: string
          environment?: string
          id?: string
          is_active?: boolean
          name?: string
          password?: string
          sap_client?: string
          updated_at?: string
          username?: string
        }
        Update: {
          base_url?: string
          created_at?: string
          description?: string
          environment?: string
          id?: string
          is_active?: boolean
          name?: string
          password?: string
          sap_client?: string
          updated_at?: string
          username?: string
        }
        Relationships: []
      }
      um_roles: {
        Row: {
          code: string
          created_at: string
          description: string
          id: string
          name: string
          permissions: NonNullable<Json>
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          code: string
          created_at?: string
          description?: string
          id?: string
          name?: string
          permissions?: NonNullable<Json>
          updated_at?: string
        }
        Update: {
          code?: string
          created_at?: string
          description?: string
          id?: string
          name?: string
          permissions?: NonNullable<Json>
          updated_at?: string
        }
        Relationships: []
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
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
    }
    Enums: {
      app_role: "admin" | "user"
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
      app_role: ["admin", "user"],
    },
  },
} as const
