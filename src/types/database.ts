// GENERADO desde Supabase (generate_typescript_types, proyecto jlqctjraeqcwgmxfrtfr). No editar a mano.
// Regenerar después de cada migración.
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: '17.2'
  }
  public: {
    Tables: {
      agency_clients: {
        Row: {
          agency_id: string
          created_at: string
          created_by: string | null
          end_client_id: string
          organization_id: string
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          agency_id: string
          created_at?: string
          created_by?: string | null
          end_client_id: string
          organization_id: string
          status?: string
          updated_at?: string
        }
        Update: {
          agency_id?: string
          created_at?: string
          created_by?: string | null
          end_client_id?: string
          organization_id?: string
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: 'agency_clients_organization_id_agency_id_fkey'
            columns: ['organization_id', 'agency_id']
            isOneToOne: false
            referencedRelation: 'clients'
            referencedColumns: ['organization_id', 'id']
          },
          {
            foreignKeyName: 'agency_clients_organization_id_end_client_id_fkey'
            columns: ['organization_id', 'end_client_id']
            isOneToOne: false
            referencedRelation: 'clients'
            referencedColumns: ['organization_id', 'id']
          },
        ]
      }
      audit_logs: {
        Row: {
          action: string
          actor_user_id: string | null
          business_id: string | null
          created_at: string
          entity_id: string | null
          entity_type: string
          id: number
          new_values: Json | null
          old_values: Json | null
          organization_id: string
          reason: string | null
        }
        ComputedFields: never
        Insert: {
          action: string
          actor_user_id?: string | null
          business_id?: string | null
          created_at?: string
          entity_id?: string | null
          entity_type: string
          id?: never
          new_values?: Json | null
          old_values?: Json | null
          organization_id: string
          reason?: string | null
        }
        Update: {
          action?: string
          actor_user_id?: string | null
          business_id?: string | null
          created_at?: string
          entity_id?: string | null
          entity_type?: string
          id?: never
          new_values?: Json | null
          old_values?: Json | null
          organization_id?: string
          reason?: string | null
        }
        Relationships: [
          {
            foreignKeyName: 'audit_logs_organization_id_fkey'
            columns: ['organization_id']
            isOneToOne: false
            referencedRelation: 'organizations'
            referencedColumns: ['id']
          },
        ]
      }
      business_clients: {
        Row: {
          business_id: string
          client_id: string
          contract_number: string | null
          created_at: string
          organization_id: string
          payment_terms: string | null
        }
        ComputedFields: never
        Insert: {
          business_id: string
          client_id: string
          contract_number?: string | null
          created_at?: string
          organization_id: string
          payment_terms?: string | null
        }
        Update: {
          business_id?: string
          client_id?: string
          contract_number?: string | null
          created_at?: string
          organization_id?: string
          payment_terms?: string | null
        }
        Relationships: [
          {
            foreignKeyName: 'business_clients_organization_id_business_id_fkey'
            columns: ['organization_id', 'business_id']
            isOneToOne: false
            referencedRelation: 'businesses'
            referencedColumns: ['organization_id', 'id']
          },
          {
            foreignKeyName: 'business_clients_organization_id_client_id_fkey'
            columns: ['organization_id', 'client_id']
            isOneToOne: false
            referencedRelation: 'clients'
            referencedColumns: ['organization_id', 'id']
          },
        ]
      }
      business_members: {
        Row: {
          business_id: string
          created_at: string
          extra_permissions: string[]
          id: string
          organization_id: string
          role_key: string
          status: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          business_id: string
          created_at?: string
          extra_permissions?: string[]
          id?: string
          organization_id: string
          role_key: string
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          business_id?: string
          created_at?: string
          extra_permissions?: string[]
          id?: string
          organization_id?: string
          role_key?: string
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: 'business_members_organization_id_business_id_fkey'
            columns: ['organization_id', 'business_id']
            isOneToOne: false
            referencedRelation: 'businesses'
            referencedColumns: ['organization_id', 'id']
          },
          {
            foreignKeyName: 'business_members_role_key_fkey'
            columns: ['role_key']
            isOneToOne: false
            referencedRelation: 'roles'
            referencedColumns: ['key']
          },
        ]
      }
      businesses: {
        Row: {
          accent: string
          active: boolean
          address: string | null
          base_currency: string
          created_at: string
          created_by: string | null
          default_due_days: number
          default_terms: string | null
          email: string | null
          id: string
          invoice_prefix: string
          kind: string
          legal_name: string | null
          logo_path: string | null
          name: string
          organization_id: string
          payment_instructions: NonNullable<Json>
          phone: string | null
          settings: NonNullable<Json>
          slug: string
          tax_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          accent?: string
          active?: boolean
          address?: string | null
          base_currency?: string
          created_at?: string
          created_by?: string | null
          default_due_days?: number
          default_terms?: string | null
          email?: string | null
          id?: string
          invoice_prefix: string
          kind?: string
          legal_name?: string | null
          logo_path?: string | null
          name: string
          organization_id: string
          payment_instructions?: NonNullable<Json>
          phone?: string | null
          settings?: NonNullable<Json>
          slug: string
          tax_id?: string | null
          updated_at?: string
        }
        Update: {
          accent?: string
          active?: boolean
          address?: string | null
          base_currency?: string
          created_at?: string
          created_by?: string | null
          default_due_days?: number
          default_terms?: string | null
          email?: string | null
          id?: string
          invoice_prefix?: string
          kind?: string
          legal_name?: string | null
          logo_path?: string | null
          name?: string
          organization_id?: string
          payment_instructions?: NonNullable<Json>
          phone?: string | null
          settings?: NonNullable<Json>
          slug?: string
          tax_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: 'businesses_base_currency_fkey'
            columns: ['base_currency']
            isOneToOne: false
            referencedRelation: 'currencies'
            referencedColumns: ['code']
          },
          {
            foreignKeyName: 'businesses_organization_id_fkey'
            columns: ['organization_id']
            isOneToOne: false
            referencedRelation: 'organizations'
            referencedColumns: ['id']
          },
        ]
      }
      client_users: {
        Row: {
          access_status: string
          client_id: string
          created_at: string
          created_by: string | null
          id: string
          organization_id: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          access_status?: string
          client_id: string
          created_at?: string
          created_by?: string | null
          id?: string
          organization_id: string
          updated_at?: string
          user_id: string
        }
        Update: {
          access_status?: string
          client_id?: string
          created_at?: string
          created_by?: string | null
          id?: string
          organization_id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: 'client_users_organization_id_client_id_fkey'
            columns: ['organization_id', 'client_id']
            isOneToOne: false
            referencedRelation: 'clients'
            referencedColumns: ['organization_id', 'id']
          },
        ]
      }
      clients: {
        Row: {
          address: string | null
          client_type: string
          country: string | null
          created_at: string
          created_by: string | null
          email: string | null
          id: string
          legacy_ref: string | null
          name: string
          notes: string | null
          organization_id: string
          phone: string | null
          status: string
          tax_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          address?: string | null
          client_type?: string
          country?: string | null
          created_at?: string
          created_by?: string | null
          email?: string | null
          id?: string
          legacy_ref?: string | null
          name: string
          notes?: string | null
          organization_id: string
          phone?: string | null
          status?: string
          tax_id?: string | null
          updated_at?: string
        }
        Update: {
          address?: string | null
          client_type?: string
          country?: string | null
          created_at?: string
          created_by?: string | null
          email?: string | null
          id?: string
          legacy_ref?: string | null
          name?: string
          notes?: string | null
          organization_id?: string
          phone?: string | null
          status?: string
          tax_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: 'clients_organization_id_fkey'
            columns: ['organization_id']
            isOneToOne: false
            referencedRelation: 'organizations'
            referencedColumns: ['id']
          },
        ]
      }
      currencies: {
        Row: {
          active: boolean
          code: string
          decimal_places: number
          name: string
          sort_order: number
          symbol: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          code: string
          decimal_places?: number
          name: string
          sort_order?: number
          symbol: string
        }
        Update: {
          active?: boolean
          code?: string
          decimal_places?: number
          name?: string
          sort_order?: number
          symbol?: string
        }
        Relationships: []
      }
      document_versions: {
        Row: {
          business_id: string
          created_at: string
          created_by: string | null
          id: string
          invoice_id: string
          kind: string
          organization_id: string
          render_key: string
          sha256: string
          size_bytes: number
          snapshot_id: string
          storage_path: string
        }
        ComputedFields: never
        Insert: {
          business_id: string
          created_at?: string
          created_by?: string | null
          id?: string
          invoice_id: string
          kind: string
          organization_id: string
          render_key?: string
          sha256: string
          size_bytes: number
          snapshot_id: string
          storage_path: string
        }
        Update: {
          business_id?: string
          created_at?: string
          created_by?: string | null
          id?: string
          invoice_id?: string
          kind?: string
          organization_id?: string
          render_key?: string
          sha256?: string
          size_bytes?: number
          snapshot_id?: string
          storage_path?: string
        }
        Relationships: [
          {
            foreignKeyName: 'document_versions_business_id_invoice_id_fkey'
            columns: ['business_id', 'invoice_id']
            isOneToOne: false
            referencedRelation: 'invoices'
            referencedColumns: ['business_id', 'id']
          },
          {
            foreignKeyName: 'document_versions_snapshot_id_fkey'
            columns: ['snapshot_id']
            isOneToOne: false
            referencedRelation: 'invoice_snapshots'
            referencedColumns: ['id']
          },
        ]
      }
      exchange_rates: {
        Row: {
          base: string
          created_at: string
          created_by: string | null
          effective_date: string
          fetched_at: string | null
          id: string
          note: string | null
          organization_id: string
          overrides_id: string | null
          quote: string
          rate: number
          source: string
        }
        ComputedFields: never
        Insert: {
          base: string
          created_at?: string
          created_by?: string | null
          effective_date: string
          fetched_at?: string | null
          id?: string
          note?: string | null
          organization_id: string
          overrides_id?: string | null
          quote: string
          rate: number
          source: string
        }
        Update: {
          base?: string
          created_at?: string
          created_by?: string | null
          effective_date?: string
          fetched_at?: string | null
          id?: string
          note?: string | null
          organization_id?: string
          overrides_id?: string | null
          quote?: string
          rate?: number
          source?: string
        }
        Relationships: [
          {
            foreignKeyName: 'exchange_rates_base_fkey'
            columns: ['base']
            isOneToOne: false
            referencedRelation: 'currencies'
            referencedColumns: ['code']
          },
          {
            foreignKeyName: 'exchange_rates_organization_id_fkey'
            columns: ['organization_id']
            isOneToOne: false
            referencedRelation: 'organizations'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'exchange_rates_overrides_id_fkey'
            columns: ['overrides_id']
            isOneToOne: false
            referencedRelation: 'exchange_rates'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'exchange_rates_quote_fkey'
            columns: ['quote']
            isOneToOne: false
            referencedRelation: 'currencies'
            referencedColumns: ['code']
          },
        ]
      }
      expense_categories: {
        Row: {
          active: boolean
          business_id: string
          cost_type: string
          created_at: string
          created_by: string | null
          id: string
          name: string
          organization_id: string
          sort_order: number
          system_key: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          business_id: string
          cost_type?: string
          created_at?: string
          created_by?: string | null
          id?: string
          name: string
          organization_id: string
          sort_order?: number
          system_key?: string | null
          updated_at?: string
        }
        Update: {
          active?: boolean
          business_id?: string
          cost_type?: string
          created_at?: string
          created_by?: string | null
          id?: string
          name?: string
          organization_id?: string
          sort_order?: number
          system_key?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: 'expense_categories_organization_id_business_id_fkey'
            columns: ['organization_id', 'business_id']
            isOneToOne: false
            referencedRelation: 'businesses'
            referencedColumns: ['organization_id', 'id']
          },
        ]
      }
      expense_disbursements: {
        Row: {
          amount: number
          amount_applied: number
          business_id: string
          created_at: string
          created_by: string | null
          currency: string
          exchange_rate_id: string | null
          expense_id: string
          id: string
          idempotency_key: string | null
          method_id: string | null
          organization_id: string
          payment_date: string
          rate_used: number | null
          receipt_path: string | null
          reference: string | null
          status: string
          void_reason: string | null
          voided_at: string | null
          voided_by: string | null
        }
        ComputedFields: never
        Insert: {
          amount: number
          amount_applied: number
          business_id: string
          created_at?: string
          created_by?: string | null
          currency: string
          exchange_rate_id?: string | null
          expense_id: string
          id?: string
          idempotency_key?: string | null
          method_id?: string | null
          organization_id: string
          payment_date: string
          rate_used?: number | null
          receipt_path?: string | null
          reference?: string | null
          status?: string
          void_reason?: string | null
          voided_at?: string | null
          voided_by?: string | null
        }
        Update: {
          amount?: number
          amount_applied?: number
          business_id?: string
          created_at?: string
          created_by?: string | null
          currency?: string
          exchange_rate_id?: string | null
          expense_id?: string
          id?: string
          idempotency_key?: string | null
          method_id?: string | null
          organization_id?: string
          payment_date?: string
          rate_used?: number | null
          receipt_path?: string | null
          reference?: string | null
          status?: string
          void_reason?: string | null
          voided_at?: string | null
          voided_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: 'expense_disbursements_business_id_expense_id_fkey'
            columns: ['business_id', 'expense_id']
            isOneToOne: false
            referencedRelation: 'expenses'
            referencedColumns: ['business_id', 'id']
          },
          {
            foreignKeyName: 'expense_disbursements_business_id_method_id_fkey'
            columns: ['business_id', 'method_id']
            isOneToOne: false
            referencedRelation: 'payment_methods'
            referencedColumns: ['business_id', 'id']
          },
          {
            foreignKeyName: 'expense_disbursements_currency_fkey'
            columns: ['currency']
            isOneToOne: false
            referencedRelation: 'currencies'
            referencedColumns: ['code']
          },
          {
            foreignKeyName: 'expense_disbursements_exchange_rate_id_fkey'
            columns: ['exchange_rate_id']
            isOneToOne: false
            referencedRelation: 'exchange_rates'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'expense_disbursements_organization_id_business_id_fkey'
            columns: ['organization_id', 'business_id']
            isOneToOne: false
            referencedRelation: 'businesses'
            referencedColumns: ['organization_id', 'id']
          },
        ]
      }
      expenses: {
        Row: {
          amount: number
          business_id: string
          category_id: string
          client_id: string | null
          cost_type: string
          created_at: string
          created_by: string | null
          currency: string
          description: string
          due_date: string | null
          expense_date: string
          id: string
          idempotency_key: string | null
          import_batch_id: string | null
          import_reverted_at: string | null
          notes: string | null
          organization_id: string
          receipt_path: string | null
          recurrence_id: string | null
          related_payment_id: string | null
          reviewed_at: string | null
          reviewed_by: string | null
          status: string
          updated_at: string
          vendor_id: string | null
          void_reason: string | null
          voided_at: string | null
          voided_by: string | null
        }
        ComputedFields: never
        Insert: {
          amount: number
          business_id: string
          category_id: string
          client_id?: string | null
          cost_type: string
          created_at?: string
          created_by?: string | null
          currency: string
          description: string
          due_date?: string | null
          expense_date: string
          id?: string
          idempotency_key?: string | null
          import_batch_id?: string | null
          import_reverted_at?: string | null
          notes?: string | null
          organization_id: string
          receipt_path?: string | null
          recurrence_id?: string | null
          related_payment_id?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
          updated_at?: string
          vendor_id?: string | null
          void_reason?: string | null
          voided_at?: string | null
          voided_by?: string | null
        }
        Update: {
          amount?: number
          business_id?: string
          category_id?: string
          client_id?: string | null
          cost_type?: string
          created_at?: string
          created_by?: string | null
          currency?: string
          description?: string
          due_date?: string | null
          expense_date?: string
          id?: string
          idempotency_key?: string | null
          import_batch_id?: string | null
          import_reverted_at?: string | null
          notes?: string | null
          organization_id?: string
          receipt_path?: string | null
          recurrence_id?: string | null
          related_payment_id?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
          updated_at?: string
          vendor_id?: string | null
          void_reason?: string | null
          voided_at?: string | null
          voided_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: 'expenses_business_id_category_id_fkey'
            columns: ['business_id', 'category_id']
            isOneToOne: false
            referencedRelation: 'expense_categories'
            referencedColumns: ['business_id', 'id']
          },
          {
            foreignKeyName: 'expenses_business_id_recurrence_id_fkey'
            columns: ['business_id', 'recurrence_id']
            isOneToOne: false
            referencedRelation: 'recurring_expenses'
            referencedColumns: ['business_id', 'id']
          },
          {
            foreignKeyName: 'expenses_business_id_related_payment_id_fkey'
            columns: ['business_id', 'related_payment_id']
            isOneToOne: false
            referencedRelation: 'payments'
            referencedColumns: ['business_id', 'id']
          },
          {
            foreignKeyName: 'expenses_business_id_vendor_id_fkey'
            columns: ['business_id', 'vendor_id']
            isOneToOne: false
            referencedRelation: 'vendors'
            referencedColumns: ['business_id', 'id']
          },
          {
            foreignKeyName: 'expenses_currency_fkey'
            columns: ['currency']
            isOneToOne: false
            referencedRelation: 'currencies'
            referencedColumns: ['code']
          },
          {
            foreignKeyName: 'expenses_import_fk'
            columns: ['business_id', 'import_batch_id']
            isOneToOne: false
            referencedRelation: 'import_batches'
            referencedColumns: ['business_id', 'id']
          },
          {
            foreignKeyName: 'expenses_organization_id_business_id_fkey'
            columns: ['organization_id', 'business_id']
            isOneToOne: false
            referencedRelation: 'businesses'
            referencedColumns: ['organization_id', 'id']
          },
          {
            foreignKeyName: 'expenses_organization_id_client_id_fkey'
            columns: ['organization_id', 'client_id']
            isOneToOne: false
            referencedRelation: 'clients'
            referencedColumns: ['organization_id', 'id']
          },
        ]
      }
      import_batches: {
        Row: {
          business_id: string
          counts: NonNullable<Json>
          created_at: string
          created_by: string | null
          id: string
          label: string
          organization_id: string
          previous_next_number: number | null
          reconciliation: NonNullable<Json>
          revert_reason: string | null
          reverted_at: string | null
          reverted_by: string | null
          source: string
          status: string
        }
        ComputedFields: never
        Insert: {
          business_id: string
          counts?: NonNullable<Json>
          created_at?: string
          created_by?: string | null
          id?: string
          label: string
          organization_id: string
          previous_next_number?: number | null
          reconciliation?: NonNullable<Json>
          revert_reason?: string | null
          reverted_at?: string | null
          reverted_by?: string | null
          source: string
          status?: string
        }
        Update: {
          business_id?: string
          counts?: NonNullable<Json>
          created_at?: string
          created_by?: string | null
          id?: string
          label?: string
          organization_id?: string
          previous_next_number?: number | null
          reconciliation?: NonNullable<Json>
          revert_reason?: string | null
          reverted_at?: string | null
          reverted_by?: string | null
          source?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: 'import_batches_organization_id_business_id_fkey'
            columns: ['organization_id', 'business_id']
            isOneToOne: false
            referencedRelation: 'businesses'
            referencedColumns: ['organization_id', 'id']
          },
        ]
      }
      import_rows: {
        Row: {
          batch_id: string
          business_id: string
          data: NonNullable<Json>
          entity_id: string | null
          external_id: string | null
          id: string
          kind: string
          message: string | null
          organization_id: string
          original: NonNullable<Json>
          outcome: string
          row_number: number
          source: string
        }
        ComputedFields: never
        Insert: {
          batch_id: string
          business_id: string
          data: NonNullable<Json>
          entity_id?: string | null
          external_id?: string | null
          id?: string
          kind: string
          message?: string | null
          organization_id: string
          original: NonNullable<Json>
          outcome: string
          row_number: number
          source: string
        }
        Update: {
          batch_id?: string
          business_id?: string
          data?: NonNullable<Json>
          entity_id?: string | null
          external_id?: string | null
          id?: string
          kind?: string
          message?: string | null
          organization_id?: string
          original?: NonNullable<Json>
          outcome?: string
          row_number?: number
          source?: string
        }
        Relationships: [
          {
            foreignKeyName: 'import_rows_business_id_batch_id_fkey'
            columns: ['business_id', 'batch_id']
            isOneToOne: false
            referencedRelation: 'import_batches'
            referencedColumns: ['business_id', 'id']
          },
        ]
      }
      invitations: {
        Row: {
          accepted_at: string | null
          accepted_by: string | null
          business_ids: string[]
          client_id: string | null
          created_at: string
          email: string
          expires_at: string
          id: string
          invited_by: string | null
          organization_id: string
          revoked_at: string | null
          revoked_by: string | null
          role_key: string
          token_hash: string
        }
        ComputedFields: never
        Insert: {
          accepted_at?: string | null
          accepted_by?: string | null
          business_ids: string[]
          client_id?: string | null
          created_at?: string
          email: string
          expires_at: string
          id?: string
          invited_by?: string | null
          organization_id: string
          revoked_at?: string | null
          revoked_by?: string | null
          role_key: string
          token_hash: string
        }
        Update: {
          accepted_at?: string | null
          accepted_by?: string | null
          business_ids?: string[]
          client_id?: string | null
          created_at?: string
          email?: string
          expires_at?: string
          id?: string
          invited_by?: string | null
          organization_id?: string
          revoked_at?: string | null
          revoked_by?: string | null
          role_key?: string
          token_hash?: string
        }
        Relationships: [
          {
            foreignKeyName: 'invitations_organization_id_client_id_fkey'
            columns: ['organization_id', 'client_id']
            isOneToOne: false
            referencedRelation: 'clients'
            referencedColumns: ['organization_id', 'id']
          },
          {
            foreignKeyName: 'invitations_organization_id_fkey'
            columns: ['organization_id']
            isOneToOne: false
            referencedRelation: 'organizations'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'invitations_role_key_fkey'
            columns: ['role_key']
            isOneToOne: false
            referencedRelation: 'roles'
            referencedColumns: ['key']
          },
        ]
      }
      invoice_items: {
        Row: {
          business_id: string
          description: string
          drive_url: string | null
          end_client_id: string | null
          id: string
          invoice_id: string
          item_type: string
          line_discount: number
          line_total: number
          notes: string | null
          organization_id: string
          quantity: number
          service_id: string | null
          service_name: string | null
          service_period_end: string | null
          service_period_start: string | null
          sort_order: number
          unit: string | null
          unit_price: number
        }
        ComputedFields: never
        Insert: {
          business_id: string
          description: string
          drive_url?: string | null
          end_client_id?: string | null
          id?: string
          invoice_id: string
          item_type?: string
          line_discount?: number
          line_total: number
          notes?: string | null
          organization_id: string
          quantity: number
          service_id?: string | null
          service_name?: string | null
          service_period_end?: string | null
          service_period_start?: string | null
          sort_order: number
          unit?: string | null
          unit_price: number
        }
        Update: {
          business_id?: string
          description?: string
          drive_url?: string | null
          end_client_id?: string | null
          id?: string
          invoice_id?: string
          item_type?: string
          line_discount?: number
          line_total?: number
          notes?: string | null
          organization_id?: string
          quantity?: number
          service_id?: string | null
          service_name?: string | null
          service_period_end?: string | null
          service_period_start?: string | null
          sort_order?: number
          unit?: string | null
          unit_price?: number
        }
        Relationships: [
          {
            foreignKeyName: 'invoice_items_business_id_invoice_id_fkey'
            columns: ['business_id', 'invoice_id']
            isOneToOne: false
            referencedRelation: 'invoices'
            referencedColumns: ['business_id', 'id']
          },
          {
            foreignKeyName: 'invoice_items_business_id_service_id_fkey'
            columns: ['business_id', 'service_id']
            isOneToOne: false
            referencedRelation: 'services'
            referencedColumns: ['business_id', 'id']
          },
          {
            foreignKeyName: 'invoice_items_organization_id_business_id_fkey'
            columns: ['organization_id', 'business_id']
            isOneToOne: false
            referencedRelation: 'businesses'
            referencedColumns: ['organization_id', 'id']
          },
          {
            foreignKeyName: 'invoice_items_organization_id_end_client_id_fkey'
            columns: ['organization_id', 'end_client_id']
            isOneToOne: false
            referencedRelation: 'clients'
            referencedColumns: ['organization_id', 'id']
          },
        ]
      }
      invoice_sequences: {
        Row: {
          business_id: string
          next_number: number
          organization_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          business_id: string
          next_number?: number
          organization_id: string
          updated_at?: string
        }
        Update: {
          business_id?: string
          next_number?: number
          organization_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: 'invoice_sequences_organization_id_business_id_fkey'
            columns: ['organization_id', 'business_id']
            isOneToOne: false
            referencedRelation: 'businesses'
            referencedColumns: ['organization_id', 'id']
          },
        ]
      }
      invoice_snapshots: {
        Row: {
          business_id: string
          content_sha256: string
          created_at: string
          created_by: string | null
          id: string
          invoice_id: string
          organization_id: string
          payload: NonNullable<Json>
          version: number
        }
        ComputedFields: never
        Insert: {
          business_id: string
          content_sha256: string
          created_at?: string
          created_by?: string | null
          id?: string
          invoice_id: string
          organization_id: string
          payload: NonNullable<Json>
          version: number
        }
        Update: {
          business_id?: string
          content_sha256?: string
          created_at?: string
          created_by?: string | null
          id?: string
          invoice_id?: string
          organization_id?: string
          payload?: NonNullable<Json>
          version?: number
        }
        Relationships: [
          {
            foreignKeyName: 'invoice_snapshots_business_id_invoice_id_fkey'
            columns: ['business_id', 'invoice_id']
            isOneToOne: false
            referencedRelation: 'invoices'
            referencedColumns: ['business_id', 'id']
          },
        ]
      }
      invoice_taxes: {
        Row: {
          amount: number
          base_amount: number
          business_id: string
          id: string
          invoice_id: string
          name_snapshot: string
          organization_id: string
          rate_snapshot: number
          tax_rate_id: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          base_amount: number
          business_id: string
          id?: string
          invoice_id: string
          name_snapshot: string
          organization_id: string
          rate_snapshot: number
          tax_rate_id: string
        }
        Update: {
          amount?: number
          base_amount?: number
          business_id?: string
          id?: string
          invoice_id?: string
          name_snapshot?: string
          organization_id?: string
          rate_snapshot?: number
          tax_rate_id?: string
        }
        Relationships: [
          {
            foreignKeyName: 'invoice_taxes_business_id_invoice_id_fkey'
            columns: ['business_id', 'invoice_id']
            isOneToOne: false
            referencedRelation: 'invoices'
            referencedColumns: ['business_id', 'id']
          },
          {
            foreignKeyName: 'invoice_taxes_business_id_tax_rate_id_fkey'
            columns: ['business_id', 'tax_rate_id']
            isOneToOne: false
            referencedRelation: 'tax_rates'
            referencedColumns: ['business_id', 'id']
          },
        ]
      }
      invoices: {
        Row: {
          business_id: string
          client_id: string
          contract_number: string | null
          created_at: string
          created_by: string | null
          currency: string
          current_snapshot_id: string | null
          discount_total: number
          due_date: string | null
          id: string
          import_batch_id: string | null
          import_reverted_at: string | null
          internal_notes: string | null
          invoice_discount: number
          invoice_number: string | null
          issue_date: string | null
          issued_at: string | null
          issued_by: string | null
          notes: string | null
          organization_id: string
          sequence_number: number | null
          service_period_end: string | null
          service_period_start: string | null
          status: string
          subtotal: number
          tax_total: number
          terms: string | null
          total: number
          updated_at: string
          version: number
          void_reason: string | null
          voided_at: string | null
          voided_by: string | null
        }
        ComputedFields: never
        Insert: {
          business_id: string
          client_id: string
          contract_number?: string | null
          created_at?: string
          created_by?: string | null
          currency: string
          current_snapshot_id?: string | null
          discount_total?: number
          due_date?: string | null
          id?: string
          import_batch_id?: string | null
          import_reverted_at?: string | null
          internal_notes?: string | null
          invoice_discount?: number
          invoice_number?: string | null
          issue_date?: string | null
          issued_at?: string | null
          issued_by?: string | null
          notes?: string | null
          organization_id: string
          sequence_number?: number | null
          service_period_end?: string | null
          service_period_start?: string | null
          status?: string
          subtotal?: number
          tax_total?: number
          terms?: string | null
          total?: number
          updated_at?: string
          version?: number
          void_reason?: string | null
          voided_at?: string | null
          voided_by?: string | null
        }
        Update: {
          business_id?: string
          client_id?: string
          contract_number?: string | null
          created_at?: string
          created_by?: string | null
          currency?: string
          current_snapshot_id?: string | null
          discount_total?: number
          due_date?: string | null
          id?: string
          import_batch_id?: string | null
          import_reverted_at?: string | null
          internal_notes?: string | null
          invoice_discount?: number
          invoice_number?: string | null
          issue_date?: string | null
          issued_at?: string | null
          issued_by?: string | null
          notes?: string | null
          organization_id?: string
          sequence_number?: number | null
          service_period_end?: string | null
          service_period_start?: string | null
          status?: string
          subtotal?: number
          tax_total?: number
          terms?: string | null
          total?: number
          updated_at?: string
          version?: number
          void_reason?: string | null
          voided_at?: string | null
          voided_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: 'invoices_currency_fkey'
            columns: ['currency']
            isOneToOne: false
            referencedRelation: 'currencies'
            referencedColumns: ['code']
          },
          {
            foreignKeyName: 'invoices_import_fk'
            columns: ['business_id', 'import_batch_id']
            isOneToOne: false
            referencedRelation: 'import_batches'
            referencedColumns: ['business_id', 'id']
          },
          {
            foreignKeyName: 'invoices_organization_id_business_id_fkey'
            columns: ['organization_id', 'business_id']
            isOneToOne: false
            referencedRelation: 'businesses'
            referencedColumns: ['organization_id', 'id']
          },
          {
            foreignKeyName: 'invoices_organization_id_client_id_fkey'
            columns: ['organization_id', 'client_id']
            isOneToOne: false
            referencedRelation: 'clients'
            referencedColumns: ['organization_id', 'id']
          },
          {
            foreignKeyName: 'invoices_snapshot_fk'
            columns: ['current_snapshot_id']
            isOneToOne: false
            referencedRelation: 'invoice_snapshots'
            referencedColumns: ['id']
          },
        ]
      }
      memberships: {
        Row: {
          created_at: string
          id: string
          organization_id: string
          role_key: string
          status: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          organization_id: string
          role_key: string
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          organization_id?: string
          role_key?: string
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: 'memberships_organization_id_fkey'
            columns: ['organization_id']
            isOneToOne: false
            referencedRelation: 'organizations'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'memberships_role_key_fkey'
            columns: ['role_key']
            isOneToOne: false
            referencedRelation: 'roles'
            referencedColumns: ['key']
          },
        ]
      }
      organizations: {
        Row: {
          created_at: string
          id: string
          name: string
          reporting_currency: string
          revenue_recognition: string
          settings: NonNullable<Json>
          timezone: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          name: string
          reporting_currency?: string
          revenue_recognition?: string
          settings?: NonNullable<Json>
          timezone?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          reporting_currency?: string
          revenue_recognition?: string
          settings?: NonNullable<Json>
          timezone?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: 'organizations_reporting_currency_fkey'
            columns: ['reporting_currency']
            isOneToOne: false
            referencedRelation: 'currencies'
            referencedColumns: ['code']
          },
        ]
      }
      payment_allocations: {
        Row: {
          amount_applied: number
          amount_from_payment: number
          business_id: string
          created_at: string
          created_by: string | null
          exchange_rate_id: string | null
          id: string
          invoice_id: string
          organization_id: string
          payment_id: string
          rate_used: number | null
          reverse_reason: string | null
          reversed_at: string | null
          reversed_by: string | null
          status: string
        }
        ComputedFields: never
        Insert: {
          amount_applied: number
          amount_from_payment: number
          business_id: string
          created_at?: string
          created_by?: string | null
          exchange_rate_id?: string | null
          id?: string
          invoice_id: string
          organization_id: string
          payment_id: string
          rate_used?: number | null
          reverse_reason?: string | null
          reversed_at?: string | null
          reversed_by?: string | null
          status?: string
        }
        Update: {
          amount_applied?: number
          amount_from_payment?: number
          business_id?: string
          created_at?: string
          created_by?: string | null
          exchange_rate_id?: string | null
          id?: string
          invoice_id?: string
          organization_id?: string
          payment_id?: string
          rate_used?: number | null
          reverse_reason?: string | null
          reversed_at?: string | null
          reversed_by?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: 'payment_allocations_business_id_invoice_id_fkey'
            columns: ['business_id', 'invoice_id']
            isOneToOne: false
            referencedRelation: 'invoices'
            referencedColumns: ['business_id', 'id']
          },
          {
            foreignKeyName: 'payment_allocations_business_id_payment_id_fkey'
            columns: ['business_id', 'payment_id']
            isOneToOne: false
            referencedRelation: 'payments'
            referencedColumns: ['business_id', 'id']
          },
          {
            foreignKeyName: 'payment_allocations_exchange_rate_id_fkey'
            columns: ['exchange_rate_id']
            isOneToOne: false
            referencedRelation: 'exchange_rates'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'payment_allocations_organization_id_business_id_fkey'
            columns: ['organization_id', 'business_id']
            isOneToOne: false
            referencedRelation: 'businesses'
            referencedColumns: ['organization_id', 'id']
          },
        ]
      }
      payment_methods: {
        Row: {
          active: boolean
          business_id: string
          created_at: string
          created_by: string | null
          id: string
          kind: string
          name: string
          organization_id: string
          sort_order: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          business_id: string
          created_at?: string
          created_by?: string | null
          id?: string
          kind?: string
          name: string
          organization_id: string
          sort_order?: number
          updated_at?: string
        }
        Update: {
          active?: boolean
          business_id?: string
          created_at?: string
          created_by?: string | null
          id?: string
          kind?: string
          name?: string
          organization_id?: string
          sort_order?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: 'payment_methods_organization_id_business_id_fkey'
            columns: ['organization_id', 'business_id']
            isOneToOne: false
            referencedRelation: 'businesses'
            referencedColumns: ['organization_id', 'id']
          },
        ]
      }
      payments: {
        Row: {
          amount: number
          business_id: string
          client_id: string
          created_at: string
          created_by: string | null
          currency: string
          id: string
          idempotency_key: string | null
          import_batch_id: string | null
          import_reverted_at: string | null
          method_id: string | null
          notes: string | null
          organization_id: string
          payment_date: string | null
          receipt_path: string | null
          reference: string | null
          status: string
          updated_at: string
          void_reason: string | null
          voided_at: string | null
          voided_by: string | null
        }
        ComputedFields: never
        Insert: {
          amount: number
          business_id: string
          client_id: string
          created_at?: string
          created_by?: string | null
          currency: string
          id?: string
          idempotency_key?: string | null
          import_batch_id?: string | null
          import_reverted_at?: string | null
          method_id?: string | null
          notes?: string | null
          organization_id: string
          payment_date?: string | null
          receipt_path?: string | null
          reference?: string | null
          status?: string
          updated_at?: string
          void_reason?: string | null
          voided_at?: string | null
          voided_by?: string | null
        }
        Update: {
          amount?: number
          business_id?: string
          client_id?: string
          created_at?: string
          created_by?: string | null
          currency?: string
          id?: string
          idempotency_key?: string | null
          import_batch_id?: string | null
          import_reverted_at?: string | null
          method_id?: string | null
          notes?: string | null
          organization_id?: string
          payment_date?: string | null
          receipt_path?: string | null
          reference?: string | null
          status?: string
          updated_at?: string
          void_reason?: string | null
          voided_at?: string | null
          voided_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: 'payments_business_id_method_id_fkey'
            columns: ['business_id', 'method_id']
            isOneToOne: false
            referencedRelation: 'payment_methods'
            referencedColumns: ['business_id', 'id']
          },
          {
            foreignKeyName: 'payments_currency_fkey'
            columns: ['currency']
            isOneToOne: false
            referencedRelation: 'currencies'
            referencedColumns: ['code']
          },
          {
            foreignKeyName: 'payments_import_fk'
            columns: ['business_id', 'import_batch_id']
            isOneToOne: false
            referencedRelation: 'import_batches'
            referencedColumns: ['business_id', 'id']
          },
          {
            foreignKeyName: 'payments_organization_id_business_id_fkey'
            columns: ['organization_id', 'business_id']
            isOneToOne: false
            referencedRelation: 'businesses'
            referencedColumns: ['organization_id', 'id']
          },
          {
            foreignKeyName: 'payments_organization_id_client_id_fkey'
            columns: ['organization_id', 'client_id']
            isOneToOne: false
            referencedRelation: 'clients'
            referencedColumns: ['organization_id', 'id']
          },
        ]
      }
      permissions: {
        Row: {
          description: string
          grantable: boolean
          key: string
        }
        ComputedFields: never
        Insert: {
          description: string
          grantable?: boolean
          key: string
        }
        Update: {
          description?: string
          grantable?: boolean
          key?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          avatar_path: string | null
          created_at: string
          full_name: string | null
          id: string
          locale: string
          theme: string
          timezone: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          avatar_path?: string | null
          created_at?: string
          full_name?: string | null
          id: string
          locale?: string
          theme?: string
          timezone?: string | null
          updated_at?: string
        }
        Update: {
          avatar_path?: string | null
          created_at?: string
          full_name?: string | null
          id?: string
          locale?: string
          theme?: string
          timezone?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      public_invoice_links: {
        Row: {
          access_count: number
          business_id: string
          created_at: string
          created_by: string | null
          expires_at: string
          id: string
          invoice_id: string
          last_accessed_at: string | null
          organization_id: string
          revoked_at: string | null
          revoked_by: string | null
          token_hash: string
        }
        ComputedFields: never
        Insert: {
          access_count?: number
          business_id: string
          created_at?: string
          created_by?: string | null
          expires_at: string
          id?: string
          invoice_id: string
          last_accessed_at?: string | null
          organization_id: string
          revoked_at?: string | null
          revoked_by?: string | null
          token_hash: string
        }
        Update: {
          access_count?: number
          business_id?: string
          created_at?: string
          created_by?: string | null
          expires_at?: string
          id?: string
          invoice_id?: string
          last_accessed_at?: string | null
          organization_id?: string
          revoked_at?: string | null
          revoked_by?: string | null
          token_hash?: string
        }
        Relationships: [
          {
            foreignKeyName: 'public_invoice_links_business_id_invoice_id_fkey'
            columns: ['business_id', 'invoice_id']
            isOneToOne: false
            referencedRelation: 'invoices'
            referencedColumns: ['business_id', 'id']
          },
        ]
      }
      recurring_expenses: {
        Row: {
          amount: number
          business_id: string
          category_id: string
          client_id: string | null
          cost_type: string
          created_at: string
          created_by: string | null
          currency: string
          description: string
          end_date: string | null
          frequency: string
          id: string
          last_generated_id: string | null
          next_run_date: string
          notes: string | null
          organization_id: string
          status: string
          updated_at: string
          vendor_id: string | null
        }
        ComputedFields: never
        Insert: {
          amount: number
          business_id: string
          category_id: string
          client_id?: string | null
          cost_type: string
          created_at?: string
          created_by?: string | null
          currency: string
          description: string
          end_date?: string | null
          frequency: string
          id?: string
          last_generated_id?: string | null
          next_run_date: string
          notes?: string | null
          organization_id: string
          status?: string
          updated_at?: string
          vendor_id?: string | null
        }
        Update: {
          amount?: number
          business_id?: string
          category_id?: string
          client_id?: string | null
          cost_type?: string
          created_at?: string
          created_by?: string | null
          currency?: string
          description?: string
          end_date?: string | null
          frequency?: string
          id?: string
          last_generated_id?: string | null
          next_run_date?: string
          notes?: string | null
          organization_id?: string
          status?: string
          updated_at?: string
          vendor_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: 'recurring_expenses_business_id_category_id_fkey'
            columns: ['business_id', 'category_id']
            isOneToOne: false
            referencedRelation: 'expense_categories'
            referencedColumns: ['business_id', 'id']
          },
          {
            foreignKeyName: 'recurring_expenses_business_id_last_generated_id_fkey'
            columns: ['business_id', 'last_generated_id']
            isOneToOne: false
            referencedRelation: 'expenses'
            referencedColumns: ['business_id', 'id']
          },
          {
            foreignKeyName: 'recurring_expenses_business_id_vendor_id_fkey'
            columns: ['business_id', 'vendor_id']
            isOneToOne: false
            referencedRelation: 'vendors'
            referencedColumns: ['business_id', 'id']
          },
          {
            foreignKeyName: 'recurring_expenses_currency_fkey'
            columns: ['currency']
            isOneToOne: false
            referencedRelation: 'currencies'
            referencedColumns: ['code']
          },
          {
            foreignKeyName: 'recurring_expenses_organization_id_business_id_fkey'
            columns: ['organization_id', 'business_id']
            isOneToOne: false
            referencedRelation: 'businesses'
            referencedColumns: ['organization_id', 'id']
          },
          {
            foreignKeyName: 'recurring_expenses_organization_id_client_id_fkey'
            columns: ['organization_id', 'client_id']
            isOneToOne: false
            referencedRelation: 'clients'
            referencedColumns: ['organization_id', 'id']
          },
        ]
      }
      role_permissions: {
        Row: {
          permission_key: string
          role_key: string
        }
        ComputedFields: never
        Insert: {
          permission_key: string
          role_key: string
        }
        Update: {
          permission_key?: string
          role_key?: string
        }
        Relationships: [
          {
            foreignKeyName: 'role_permissions_permission_key_fkey'
            columns: ['permission_key']
            isOneToOne: false
            referencedRelation: 'permissions'
            referencedColumns: ['key']
          },
          {
            foreignKeyName: 'role_permissions_role_key_fkey'
            columns: ['role_key']
            isOneToOne: false
            referencedRelation: 'roles'
            referencedColumns: ['key']
          },
        ]
      }
      roles: {
        Row: {
          description: string
          key: string
          name: string
          scope: string
        }
        ComputedFields: never
        Insert: {
          description: string
          key: string
          name: string
          scope: string
        }
        Update: {
          description?: string
          key?: string
          name?: string
          scope?: string
        }
        Relationships: []
      }
      services: {
        Row: {
          active: boolean
          business_id: string
          category: string
          created_at: string
          created_by: string | null
          currency: string
          default_price: number | null
          description: string | null
          id: string
          is_default: boolean
          name: string
          organization_id: string
          sort_order: number
          unit: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          business_id: string
          category?: string
          created_at?: string
          created_by?: string | null
          currency: string
          default_price?: number | null
          description?: string | null
          id?: string
          is_default?: boolean
          name: string
          organization_id: string
          sort_order?: number
          unit?: string
          updated_at?: string
        }
        Update: {
          active?: boolean
          business_id?: string
          category?: string
          created_at?: string
          created_by?: string | null
          currency?: string
          default_price?: number | null
          description?: string | null
          id?: string
          is_default?: boolean
          name?: string
          organization_id?: string
          sort_order?: number
          unit?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: 'services_currency_fkey'
            columns: ['currency']
            isOneToOne: false
            referencedRelation: 'currencies'
            referencedColumns: ['code']
          },
          {
            foreignKeyName: 'services_organization_id_business_id_fkey'
            columns: ['organization_id', 'business_id']
            isOneToOne: false
            referencedRelation: 'businesses'
            referencedColumns: ['organization_id', 'id']
          },
        ]
      }
      tax_rates: {
        Row: {
          active: boolean
          business_id: string
          created_at: string
          created_by: string | null
          id: string
          name: string
          organization_id: string
          rate: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          business_id: string
          created_at?: string
          created_by?: string | null
          id?: string
          name: string
          organization_id: string
          rate: number
          updated_at?: string
        }
        Update: {
          active?: boolean
          business_id?: string
          created_at?: string
          created_by?: string | null
          id?: string
          name?: string
          organization_id?: string
          rate?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: 'tax_rates_organization_id_business_id_fkey'
            columns: ['organization_id', 'business_id']
            isOneToOne: false
            referencedRelation: 'businesses'
            referencedColumns: ['organization_id', 'id']
          },
        ]
      }
      vendors: {
        Row: {
          active: boolean
          business_id: string
          created_at: string
          created_by: string | null
          email: string | null
          id: string
          name: string
          notes: string | null
          organization_id: string
          phone: string | null
          tax_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          business_id: string
          created_at?: string
          created_by?: string | null
          email?: string | null
          id?: string
          name: string
          notes?: string | null
          organization_id: string
          phone?: string | null
          tax_id?: string | null
          updated_at?: string
        }
        Update: {
          active?: boolean
          business_id?: string
          created_at?: string
          created_by?: string | null
          email?: string | null
          id?: string
          name?: string
          notes?: string | null
          organization_id?: string
          phone?: string | null
          tax_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: 'vendors_organization_id_business_id_fkey'
            columns: ['organization_id', 'business_id']
            isOneToOne: false
            referencedRelation: 'businesses'
            referencedColumns: ['organization_id', 'id']
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      accept_invitation: { Args: { p_token: string }; Returns: Json }
      allocate_payment: { Args: { p: Json }; Returns: Json }
      allow_request: {
        Args: { p_kind: string; p_subject: string }
        Returns: boolean
      }
      confirm_expense: { Args: { p: Json }; Returns: Json }
      create_invitation: { Args: { p: Json }; Returns: Json }
      create_public_link: { Args: { p: Json }; Returns: Json }
      delete_invoice_draft: { Args: { p_id: string }; Returns: Json }
      edit_invoice: { Args: { p: Json }; Returns: Json }
      export_data: { Args: Record<PropertyKey, never>; Returns: Json }
      finish_invoice_email: {
        Args: { p_error: string | null; p_id: string; p_provider_id: string | null }
        Returns: undefined
      }
      generate_recurring_expenses: { Args: { p: Json }; Returns: Json }
      get_analytics: { Args: { p: Json }; Returns: Json }
      get_client: { Args: { p_id: string }; Returns: Json }
      get_client_billing: { Args: { p_client: string }; Returns: Json }
      get_expense: { Args: { p_id: string }; Returns: Json }
      get_expense_options: { Args: { p_business: string }; Returns: Json }
      get_debtors: { Args: { p: Json }; Returns: Json }
      get_export: { Args: { p: Json }; Returns: Json }
      get_trend: { Args: { p: Json }; Returns: Json }
      list_movements: { Args: { p: Json }; Returns: Json }
      list_years: { Args: { p_org: string }; Returns: Json }
      get_fx_report: { Args: { p: Json }; Returns: Json }
      get_generated: { Args: { p: Json }; Returns: Json }
      get_import: { Args: { p_id: string }; Returns: Json }
      get_invoice: { Args: { p_id: string }; Returns: Json }
      get_invoice_balance: { Args: { p_id: string }; Returns: Json }
      get_invoice_options: { Args: { p_business: string }; Returns: Json }
      get_payment: { Args: { p_id: string }; Returns: Json }
      get_payment_options: { Args: { p_business: string }; Returns: Json }
      get_report_rows: { Args: { p: Json }; Returns: Json }
      invitation_preview: { Args: { p_token: string }; Returns: Json }
      invite_client_user: { Args: { p: Json }; Returns: Json }
      issue_invoice: { Args: { p: Json }; Returns: Json }
      list_audit_logs: { Args: { p: Json }; Returns: Json }
      list_client_access: { Args: { p_client: string }; Returns: Json }
      list_clients: { Args: { p: Json }; Returns: Json }
      list_deliverables: { Args: { p: Json }; Returns: Json }
      list_expenses: { Args: { p: Json }; Returns: Json }
      list_imports: { Args: { p_org: string }; Returns: Json }
      list_invoice_activity: { Args: { p_invoice: string }; Returns: Json }
      list_invoices: { Args: { p: Json }; Returns: Json }
      list_members: { Args: { p_org: string }; Returns: Json }
      list_open_invoices: { Args: { p: Json }; Returns: Json }
      list_payments: { Args: { p: Json }; Returns: Json }
      list_recurring_expenses: { Args: { p: Json }; Returns: Json }
      list_services: { Args: { p: Json }; Returns: Json }
      log_invoice_activity: { Args: { p: Json }; Returns: undefined }
      me: { Args: Record<PropertyKey, never>; Returns: Json }
      portal_invoice: { Args: { p_id: string }; Returns: Json }
      portal_list_invoices: { Args: { p: Json }; Returns: Json }
      portal_list_payments: { Args: { p: Json }; Returns: Json }
      preview_rate_impact: { Args: { p: Json }; Returns: Json }
      public_invoice_by_token: {
        Args: { p_ip: string; p_token: string }
        Returns: Json
      }
      record_expense: { Args: { p: Json }; Returns: Json }
      record_expense_disbursement: { Args: { p: Json }; Returns: Json }
      record_payment: { Args: { p: Json }; Returns: Json }
      reverse_allocation: { Args: { p: Json }; Returns: Json }
      revert_import: { Args: { p: Json }; Returns: Json }
      revoke_invitation: { Args: { p_id: string }; Returns: Json }
      revoke_public_link: { Args: { p_id: string }; Returns: Json }
      run_import: { Args: { p: Json }; Returns: Json }
      save_business: { Args: { p: Json }; Returns: Json }
      save_client: { Args: { p: Json }; Returns: Json }
      save_client_billing: { Args: { p: Json }; Returns: Json }
      save_expense_category: { Args: { p: Json }; Returns: Json }
      save_invoice_draft: { Args: { p: Json }; Returns: Json }
      save_invoice_messages: { Args: { p: Json }; Returns: Json }
      save_payment_method: { Args: { p: Json }; Returns: Json }
      save_recurring_expense: { Args: { p: Json }; Returns: Json }
      save_service: { Args: { p: Json }; Returns: Json }
      save_tax_rate: { Args: { p: Json }; Returns: Json }
      save_vendor: { Args: { p: Json }; Returns: Json }
      set_agency_link: { Args: { p: Json }; Returns: Json }
      set_client_access: { Args: { p: Json }; Returns: Json }
      rate_sync_plan: { Args: never; Returns: Json }
      set_exchange_rate: { Args: { p: Json }; Returns: Json }
      sync_exchange_rates: { Args: { p: Json }; Returns: Json }
      set_invoice_sequence: { Args: { p: Json }; Returns: Json }
      start_invoice_email: { Args: { p: Json }; Returns: Json }
      update_expense: { Args: { p: Json }; Returns: Json }
      update_member_access: { Args: { p: Json }; Returns: Json }
      update_organization: { Args: { p: Json; p_org: string }; Returns: Json }
      update_profile: { Args: { p: Json }; Returns: Json }
      void_disbursement: { Args: { p: Json }; Returns: Json }
      void_expense: { Args: { p: Json }; Returns: Json }
      void_invoice: { Args: { p: Json }; Returns: Json }
      void_payment: { Args: { p: Json }; Returns: Json }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, 'public'>]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    keyof (DefaultSchema['Tables'] & DefaultSchema['Views']) | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Views'])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Views'])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema['Tables'] & DefaultSchema['Views'])
    ? (DefaultSchema['Tables'] & DefaultSchema['Views'])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends keyof DefaultSchema['Tables'] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables']
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema['Tables']
    ? DefaultSchema['Tables'][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends keyof DefaultSchema['Tables'] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables']
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema['Tables']
    ? DefaultSchema['Tables'][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema['Enums'] | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions['schema']]['Enums']
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions['schema']]['Enums'][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema['Enums']
    ? DefaultSchema['Enums'][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    keyof DefaultSchema['CompositeTypes'] | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions['schema']]['CompositeTypes']
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions['schema']]['CompositeTypes'][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema['CompositeTypes']
    ? DefaultSchema['CompositeTypes'][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {},
  },
} as const
