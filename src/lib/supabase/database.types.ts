export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type Database = {
  graphql_public: {
    Tables: {
      [_ in never]: never;
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      graphql: {
        Args: {
          extensions?: Json;
          operationName?: string;
          query?: string;
          variables?: Json;
        };
        Returns: Json;
      };
    };
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
  public: {
    Tables: {
      cheer_squad_members: {
        Row: {
          accepted_at: string | null;
          created_at: string;
          debt_id: string;
          id: string;
          invite_token: string;
          inviter_id: string;
          member_id: string | null;
          status: Database['public']['Enums']['cheer_member_status'];
        };
        Insert: {
          accepted_at?: string | null;
          created_at?: string;
          debt_id: string;
          id?: string;
          invite_token?: string;
          inviter_id: string;
          member_id?: string | null;
          status?: Database['public']['Enums']['cheer_member_status'];
        };
        Update: {
          accepted_at?: string | null;
          created_at?: string;
          debt_id?: string;
          id?: string;
          invite_token?: string;
          inviter_id?: string;
          member_id?: string | null;
          status?: Database['public']['Enums']['cheer_member_status'];
        };
        Relationships: [
          {
            foreignKeyName: 'cheer_squad_members_debt_id_fkey';
            columns: ['debt_id'];
            isOneToOne: false;
            referencedRelation: 'debts';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'cheer_squad_members_inviter_id_fkey';
            columns: ['inviter_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'cheer_squad_members_member_id_fkey';
            columns: ['member_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      cheers: {
        Row: {
          created_at: string;
          emoji: string | null;
          id: string;
          member_id: string;
          message: string | null;
          payment_id: string;
        };
        Insert: {
          created_at?: string;
          emoji?: string | null;
          id?: string;
          member_id: string;
          message?: string | null;
          payment_id: string;
        };
        Update: {
          created_at?: string;
          emoji?: string | null;
          id?: string;
          member_id?: string;
          message?: string | null;
          payment_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'cheers_member_id_fkey';
            columns: ['member_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'cheers_payment_id_fkey';
            columns: ['payment_id'];
            isOneToOne: false;
            referencedRelation: 'payments';
            referencedColumns: ['id'];
          },
        ];
      };
      comparisons: {
        Row: {
          amount: number;
          created_at: string;
          id: string;
          label: string;
          user_id: string;
        };
        Insert: {
          amount: number;
          created_at?: string;
          id?: string;
          label: string;
          user_id: string;
        };
        Update: {
          amount?: number;
          created_at?: string;
          id?: string;
          label?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'comparisons_user_id_fkey';
            columns: ['user_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      debts: {
        Row: {
          created_at: string;
          current_balance: number;
          id: string;
          interest_rate: number;
          minimum_payment: number;
          name: string;
          original_balance: number;
          payment_due_day: number | null;
          started_at: string;
          strategy: Database['public']['Enums']['debt_strategy'];
          user_id: string;
        };
        Insert: {
          created_at?: string;
          current_balance: number;
          id?: string;
          interest_rate: number;
          minimum_payment: number;
          name: string;
          original_balance: number;
          payment_due_day?: number | null;
          started_at?: string;
          strategy?: Database['public']['Enums']['debt_strategy'];
          user_id: string;
        };
        Update: {
          created_at?: string;
          current_balance?: number;
          id?: string;
          interest_rate?: number;
          minimum_payment?: number;
          name?: string;
          original_balance?: number;
          payment_due_day?: number | null;
          started_at?: string;
          strategy?: Database['public']['Enums']['debt_strategy'];
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'debts_user_id_fkey';
            columns: ['user_id'];
            isOneToOne: true;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      impulses: {
        Row: {
          amount: number;
          created_at: string;
          decide_after: string;
          decided_at: string | null;
          id: string;
          label: string;
          status: Database['public']['Enums']['impulse_status'];
          user_id: string;
        };
        Insert: {
          amount: number;
          created_at?: string;
          decide_after?: string;
          decided_at?: string | null;
          id?: string;
          label: string;
          status?: Database['public']['Enums']['impulse_status'];
          user_id: string;
        };
        Update: {
          amount?: number;
          created_at?: string;
          decide_after?: string;
          decided_at?: string | null;
          id?: string;
          label?: string;
          status?: Database['public']['Enums']['impulse_status'];
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'impulses_user_id_fkey';
            columns: ['user_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      payments: {
        Row: {
          amount: number;
          balance_after: number;
          created_at: string;
          debt_id: string;
          id: string;
          interest_portion: number;
          note: string | null;
          paid_at: string;
          principal_portion: number;
        };
        Insert: {
          amount: number;
          balance_after: number;
          created_at?: string;
          debt_id: string;
          id?: string;
          interest_portion: number;
          note?: string | null;
          paid_at?: string;
          principal_portion: number;
        };
        Update: {
          amount?: number;
          balance_after?: number;
          created_at?: string;
          debt_id?: string;
          id?: string;
          interest_portion?: number;
          note?: string | null;
          paid_at?: string;
          principal_portion?: number;
        };
        Relationships: [
          {
            foreignKeyName: 'payments_debt_id_fkey';
            columns: ['debt_id'];
            isOneToOne: false;
            referencedRelation: 'debts';
            referencedColumns: ['id'];
          },
        ];
      };
      profiles: {
        Row: {
          avatar_url: string | null;
          created_at: string;
          display_name: string | null;
          id: string;
        };
        Insert: {
          avatar_url?: string | null;
          created_at?: string;
          display_name?: string | null;
          id: string;
        };
        Update: {
          avatar_url?: string | null;
          created_at?: string;
          display_name?: string | null;
          id?: string;
        };
        Relationships: [];
      };
      skips: {
        Row: {
          amount: number;
          created_at: string;
          id: string;
          label: string;
          skipped_at: string;
          user_id: string;
        };
        Insert: {
          amount: number;
          created_at?: string;
          id?: string;
          label: string;
          skipped_at?: string;
          user_id: string;
        };
        Update: {
          amount?: number;
          created_at?: string;
          id?: string;
          label?: string;
          skipped_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'skips_user_id_fkey';
            columns: ['user_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      payment_reminders_sent: {
        Row: {
          debt_id: string;
          due_on: string;
          sent_at: string;
        };
        Insert: {
          debt_id: string;
          due_on: string;
          sent_at?: string;
        };
        Update: {
          debt_id?: string;
          due_on?: string;
          sent_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'payment_reminders_sent_debt_id_fkey';
            columns: ['debt_id'];
            isOneToOne: false;
            referencedRelation: 'debts';
            referencedColumns: ['id'];
          },
        ];
      };
      push_subscriptions: {
        Row: {
          auth: string;
          created_at: string;
          endpoint: string;
          id: string;
          p256dh: string;
          user_agent: string | null;
          user_id: string;
        };
        Insert: {
          auth: string;
          created_at?: string;
          endpoint: string;
          id?: string;
          p256dh: string;
          user_agent?: string | null;
          user_id: string;
        };
        Update: {
          auth?: string;
          created_at?: string;
          endpoint?: string;
          id?: string;
          p256dh?: string;
          user_agent?: string | null;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'push_subscriptions_user_id_fkey';
            columns: ['user_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      user_settings: {
        Row: {
          hourly_pay: number | null;
          timezone: string | null;
          updated_at: string;
          user_id: string;
        };
        Insert: {
          hourly_pay?: number | null;
          timezone?: string | null;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          hourly_pay?: number | null;
          timezone?: string | null;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'user_settings_user_id_fkey';
            columns: ['user_id'];
            isOneToOne: true;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      accept_cheer_invite: {
        Args: { _token: string };
        Returns: {
          accepted_at: string | null;
          created_at: string;
          debt_id: string;
          id: string;
          invite_token: string;
          inviter_id: string;
          member_id: string | null;
          status: Database['public']['Enums']['cheer_member_status'];
        };
        SetofOptions: {
          from: '*';
          to: 'cheer_squad_members';
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      can_access_payment: { Args: { _payment_id: string }; Returns: boolean };
      is_accepted_cheer_member: {
        Args: { _debt_id: string };
        Returns: boolean;
      };
      is_debt_owner: { Args: { _debt_id: string }; Returns: boolean };
      log_payment: {
        Args: {
          _amount: number;
          _balance_after: number;
          _debt_id: string;
          _note?: string;
        };
        Returns: {
          amount: number;
          balance_after: number;
          created_at: string;
          debt_id: string;
          id: string;
          interest_portion: number;
          note: string | null;
          paid_at: string;
          principal_portion: number;
        };
        SetofOptions: {
          from: '*';
          to: 'payments';
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      save_push_subscription: {
        Args: {
          _auth: string;
          _endpoint: string;
          _p256dh: string;
          _user_agent?: string;
        };
        Returns: undefined;
      };
      shares_cheer_connection: {
        Args: { _profile_id: string };
        Returns: boolean;
      };
    };
    Enums: {
      cheer_member_status: 'pending' | 'accepted' | 'revoked';
      debt_strategy: 'standard' | 'idr' | 'pslf' | 'other';
      impulse_status: 'waiting' | 'skipped' | 'bought';
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>;

type DefaultSchema = DatabaseWithoutInternals[Extract<
  keyof Database,
  'public'
>];

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema['Tables'] & DefaultSchema['Views'])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Views'])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Views'])[TableName] extends {
      Row: infer R;
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema['Tables'] &
        DefaultSchema['Views'])
    ? (DefaultSchema['Tables'] &
        DefaultSchema['Views'])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R;
      }
      ? R
      : never
    : never;

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema['Tables'] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables']
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'][TableName] extends {
      Insert: infer I;
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema['Tables']
    ? DefaultSchema['Tables'][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I;
      }
      ? I
      : never
    : never;

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema['Tables'] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables']
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'][TableName] extends {
      Update: infer U;
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema['Tables']
    ? DefaultSchema['Tables'][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U;
      }
      ? U
      : never
    : never;

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    keyof DefaultSchema['Enums'] | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions['schema']]['Enums']
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions['schema']]['Enums'][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema['Enums']
    ? DefaultSchema['Enums'][DefaultSchemaEnumNameOrOptions]
    : never;

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema['CompositeTypes']
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions['schema']]['CompositeTypes']
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions['schema']]['CompositeTypes'][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema['CompositeTypes']
    ? DefaultSchema['CompositeTypes'][PublicCompositeTypeNameOrOptions]
    : never;

export const Constants = {
  graphql_public: {
    Enums: {},
  },
  public: {
    Enums: {
      cheer_member_status: ['pending', 'accepted', 'revoked'],
      debt_strategy: ['standard', 'idr', 'pslf', 'other'],
      impulse_status: ['waiting', 'skipped', 'bought'],
    },
  },
} as const;
