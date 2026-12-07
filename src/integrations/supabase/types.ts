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
      actividad_asignaciones: {
        Row: {
          actividad_id: string
          created_at: string
          id: string
          responsabilidad: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          actividad_id: string
          created_at?: string
          id?: string
          responsabilidad?: string | null
          user_id: string
        }
        Update: {
          actividad_id?: string
          created_at?: string
          id?: string
          responsabilidad?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "actividad_asignaciones_actividad_id_fkey"
            columns: ["actividad_id"]
            isOneToOne: false
            referencedRelation: "actividades"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "actividad_asignaciones_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "perfiles"
            referencedColumns: ["id"]
          },
        ]
      }
      actividades: {
        Row: {
          created_at: string
          created_by: string | null
          descripcion: string | null
          evento_id: string | null
          fecha: string
          hora_fin: string | null
          hora_inicio: string | null
          id: string
          lugar: string | null
          para_todos: boolean
          publicado: boolean
          tipo: string
          titulo: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          descripcion?: string | null
          evento_id?: string | null
          fecha: string
          hora_fin?: string | null
          hora_inicio?: string | null
          id?: string
          lugar?: string | null
          para_todos?: boolean
          publicado?: boolean
          tipo: string
          titulo: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          descripcion?: string | null
          evento_id?: string | null
          fecha?: string
          hora_fin?: string | null
          hora_inicio?: string | null
          id?: string
          lugar?: string | null
          para_todos?: boolean
          publicado?: boolean
          tipo?: string
          titulo?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "actividades_evento_id_fkey"
            columns: ["evento_id"]
            isOneToOne: false
            referencedRelation: "eventos"
            referencedColumns: ["id"]
          },
        ]
      }
      estudiantes: {
        Row: {
          cargo: string | null
          created_at: string | null
          documento: string | null
          edad: number | null
          estado_cupo: string | null
          estado_pago: string | null
          foto_url: string | null
          grupo: string | null
          id: string
          nombre: string | null
          numero_cupo: number | null
          telefono: string | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          cargo?: string | null
          created_at?: string | null
          documento?: string | null
          edad?: number | null
          estado_cupo?: string | null
          estado_pago?: string | null
          foto_url?: string | null
          grupo?: string | null
          id?: string
          nombre?: string | null
          numero_cupo?: number | null
          telefono?: string | null
          user_id?: string | null
        }
        Update: {
          cargo?: string | null
          created_at?: string | null
          documento?: string | null
          edad?: number | null
          estado_cupo?: string | null
          estado_pago?: string | null
          foto_url?: string | null
          grupo?: string | null
          id?: string
          nombre?: string | null
          numero_cupo?: number | null
          telefono?: string | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "estudiantes_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "perfiles"
            referencedColumns: ["id"]
          },
        ]
      }
      eventos: {
        Row: {
          archivado: boolean
          created_at: string
          created_by: string | null
          descripcion: string | null
          fecha: string
          hora: string | null
          id: string
          lugar: string | null
          nombre: string
          publicado: boolean
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          archivado?: boolean
          created_at?: string
          created_by?: string | null
          descripcion?: string | null
          fecha: string
          hora?: string | null
          id?: string
          lugar?: string | null
          nombre: string
          publicado?: boolean
          updated_at?: string
        }
        Update: {
          archivado?: boolean
          created_at?: string
          created_by?: string | null
          descripcion?: string | null
          fecha?: string
          hora?: string | null
          id?: string
          lugar?: string | null
          nombre?: string
          publicado?: boolean
          updated_at?: string
        }
        Relationships: []
      }
      historial: {
        Row: {
          accion: string
          created_at: string
          id: string
          registro_id: string | null
          resumen: string | null
          tabla: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          accion: string
          created_at?: string
          id?: string
          registro_id?: string | null
          resumen?: string | null
          tabla: string
          user_id?: string | null
        }
        Update: {
          accion?: string
          created_at?: string
          id?: string
          registro_id?: string | null
          resumen?: string | null
          tabla?: string
          user_id?: string | null
        }
        Relationships: []
      }
      notificaciones: {
        Row: {
          created_at: string
          created_by: string | null
          id: string
          mensaje: string
          titulo: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          id?: string
          mensaje: string
          titulo: string
          user_id?: string | null
        }
        Update: {
          created_at?: string
          created_by?: string | null
          id?: string
          mensaje?: string
          titulo?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "notificaciones_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "perfiles"
            referencedColumns: ["id"]
          },
        ]
      }
      notificaciones_leidas: {
        Row: {
          leida_en: string
          notificacion_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          leida_en?: string
          notificacion_id: string
          user_id?: string
        }
        Update: {
          leida_en?: string
          notificacion_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "notificaciones_leidas_notificacion_id_fkey"
            columns: ["notificacion_id"]
            isOneToOne: false
            referencedRelation: "notificaciones"
            referencedColumns: ["id"]
          },
        ]
      }
      pagos: {
        Row: {
          concepto: string
          estado: string
          estudiante_id: string
          fecha: string
          id: string
          valor: number
        }
        ComputedFields: never
        Insert: {
          concepto: string
          estado?: string
          estudiante_id: string
          fecha?: string
          id?: string
          valor: number
        }
        Update: {
          concepto?: string
          estado?: string
          estudiante_id?: string
          fecha?: string
          id?: string
          valor?: number
        }
        Relationships: [
          {
            foreignKeyName: "pagos_estudiante_id_fkey"
            columns: ["estudiante_id"]
            isOneToOne: false
            referencedRelation: "estudiantes"
            referencedColumns: ["id"]
          },
        ]
      }
      perfiles: {
        Row: {
          activo: boolean
          created_at: string
          debe_cambiar_password: boolean
          email: string
          id: string
          nombre: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          activo?: boolean
          created_at?: string
          debe_cambiar_password?: boolean
          email: string
          id: string
          nombre?: string | null
          updated_at?: string
        }
        Update: {
          activo?: boolean
          created_at?: string
          debe_cambiar_password?: boolean
          email?: string
          id?: string
          nombre?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      roles_usuario: {
        Row: {
          id: string
          principal: boolean
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          principal?: boolean
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          id?: string
          principal?: boolean
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      solicitudes_cambio: {
        Row: {
          actividad_id: string | null
          asunto: string | null
          created_at: string
          estado: string
          fecha_propuesta: string | null
          hora_fin_propuesta: string | null
          hora_inicio_propuesta: string | null
          id: string
          motivo: string
          respuesta: string | null
          resuelto_en: string | null
          resuelto_por: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          actividad_id?: string | null
          asunto?: string | null
          created_at?: string
          estado?: string
          fecha_propuesta?: string | null
          hora_fin_propuesta?: string | null
          hora_inicio_propuesta?: string | null
          id?: string
          motivo: string
          respuesta?: string | null
          resuelto_en?: string | null
          resuelto_por?: string | null
          user_id?: string
        }
        Update: {
          actividad_id?: string | null
          asunto?: string | null
          created_at?: string
          estado?: string
          fecha_propuesta?: string | null
          hora_fin_propuesta?: string | null
          hora_inicio_propuesta?: string | null
          id?: string
          motivo?: string
          respuesta?: string | null
          resuelto_en?: string | null
          resuelto_por?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "solicitudes_cambio_actividad_id_fkey"
            columns: ["actividad_id"]
            isOneToOne: false
            referencedRelation: "actividades"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "solicitudes_cambio_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "perfiles"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      es_admin: { Args: { _user_id: string }; Returns: boolean }
      es_admin_principal: { Args: { _user_id: string }; Returns: boolean }
      es_usuario_activo: { Args: { _user_id: string }; Returns: boolean }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      registrar_persona: {
        Args: {
          p_documento: string
          p_nombre: string
          p_numero_cupo: number
          p_telefono: string
        }
        Returns: string
      }
      reservar_cupo: { Args: { p_numero: number }; Returns: string }
      resolver_solicitud: {
        Args: { p_aprobar: boolean; p_id: string; p_respuesta: string }
        Returns: string
      }
    }
    Enums: {
      app_role: "admin" | "usuario"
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
      app_role: ["admin", "usuario"],
    },
  },
} as const
