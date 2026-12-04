// written by hand from supabase/migrations until we can run `supabase gen types`
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  public: {
    Tables: {
      answers: {
        Row: {
          id: string;
          question_id: string;
          author_id: string;
          content: string;
          image_url: string | null;
          vote_count: number;
          is_best_answer: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          question_id: string;
          author_id: string;
          content: string;
          image_url?: string | null;
          vote_count?: number;
          is_best_answer?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          question_id?: string;
          author_id?: string;
          content?: string;
          image_url?: string | null;
          vote_count?: number;
          is_best_answer?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "answers_question_id_fkey";
            columns: ["question_id"];
            isOneToOne: false;
            referencedRelation: "questions";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "answers_author_id_fkey";
            columns: ["author_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      care_resources: {
        Row: {
          id: string;
          milestone: string;
          name: string;
          description: string | null;
          address: string;
          city: string | null;
          state: string | null;
          zip_code: string | null;
          country: string;
          coordinates: unknown;
          phone: string | null;
          email: string | null;
          website: string | null;
          experience_years: number | null;
          tags: string[] | null;
          rating: number | null;
          review_count: number | null;
          verified: boolean | null;
          created_at: string | null;
          updated_at: string | null;
          condition: string[] | null;
          lat: number | null;
          lng: number | null;
        };
        Insert: {
          id?: string;
          milestone: string;
          name: string;
          description?: string | null;
          address: string;
          city?: string | null;
          state?: string | null;
          zip_code?: string | null;
          country: string;
          coordinates: unknown;
          phone?: string | null;
          email?: string | null;
          website?: string | null;
          experience_years?: number | null;
          tags?: string[] | null;
          rating?: number | null;
          review_count?: number | null;
          verified?: boolean | null;
          created_at?: string | null;
          updated_at?: string | null;
          condition?: string[] | null;
          lat?: number | null;
          lng?: number | null;
        };
        Update: {
          id?: string;
          milestone?: string;
          name?: string;
          description?: string | null;
          address?: string;
          city?: string | null;
          state?: string | null;
          zip_code?: string | null;
          country?: string;
          coordinates?: unknown;
          phone?: string | null;
          email?: string | null;
          website?: string | null;
          experience_years?: number | null;
          tags?: string[] | null;
          rating?: number | null;
          review_count?: number | null;
          verified?: boolean | null;
          created_at?: string | null;
          updated_at?: string | null;
          condition?: string[] | null;
          lat?: number | null;
          lng?: number | null;
        };
        Relationships: [];
      };
      care_reviews: {
        Row: {
          id: string;
          resource_id: string;
          user_id: string | null;
          reviewer_name: string;
          rating: number;
          review_text: string;
          is_approved: boolean | null;
          created_at: string | null;
          updated_at: string | null;
        };
        Insert: {
          id?: string;
          resource_id: string;
          user_id?: string | null;
          reviewer_name: string;
          rating: number;
          review_text: string;
          is_approved?: boolean | null;
          created_at?: string | null;
          updated_at?: string | null;
        };
        Update: {
          id?: string;
          resource_id?: string;
          user_id?: string | null;
          reviewer_name?: string;
          rating?: number;
          review_text?: string;
          is_approved?: boolean | null;
          created_at?: string | null;
          updated_at?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "care_reviews_resource_id_fkey";
            columns: ["resource_id"];
            isOneToOne: false;
            referencedRelation: "care_resources";
            referencedColumns: ["id"];
          },
        ];
      };
      content_comments: {
        Row: {
          id: string;
          content_page: string;
          user_id: string | null;
          comment_text: string;
          is_anonymous: boolean | null;
          is_approved: boolean | null;
          created_at: string | null;
          updated_at: string | null;
        };
        Insert: {
          id?: string;
          content_page: string;
          user_id?: string | null;
          comment_text: string;
          is_anonymous?: boolean | null;
          is_approved?: boolean | null;
          created_at?: string | null;
          updated_at?: string | null;
        };
        Update: {
          id?: string;
          content_page?: string;
          user_id?: string | null;
          comment_text?: string;
          is_anonymous?: boolean | null;
          is_approved?: boolean | null;
          created_at?: string | null;
          updated_at?: string | null;
        };
        Relationships: [];
      };
      courses: {
        Row: {
          id: string;
          instructor_id: string;
          title: string;
          description: string;
          category: string;
          price: number;
          thumbnail_url: string | null;
          is_published: boolean;
          created_at: string;
          updated_at: string;
          search_vector: string | null;
          course_type: string;
          session_duration: number | null;
          enrollment_limit: number | null;
          is_self_paced: boolean;
          status: string;
          start_date: string | null;
          end_date: string | null;
          has_end_date: boolean | null;
          session_time: string | null;
          selected_days: string[] | null;
          frequency: string | null;
          meeting_link: string | null;
          timezone: string | null;
          age_group: string | null;
          display_order: number | null;
        };
        Insert: {
          id?: string;
          instructor_id: string;
          title: string;
          description: string;
          category: string;
          price?: number;
          thumbnail_url?: string | null;
          is_published?: boolean;
          created_at?: string;
          updated_at?: string;
          search_vector?: string | null;
          course_type: string;
          session_duration?: number | null;
          enrollment_limit?: number | null;
          is_self_paced?: boolean;
          status?: string;
          start_date?: string | null;
          end_date?: string | null;
          has_end_date?: boolean | null;
          session_time?: string | null;
          selected_days?: string[] | null;
          frequency?: string | null;
          meeting_link?: string | null;
          timezone?: string | null;
          age_group?: string | null;
          display_order?: number | null;
        };
        Update: {
          id?: string;
          instructor_id?: string;
          title?: string;
          description?: string;
          category?: string;
          price?: number;
          thumbnail_url?: string | null;
          is_published?: boolean;
          created_at?: string;
          updated_at?: string;
          search_vector?: string | null;
          course_type?: string;
          session_duration?: number | null;
          enrollment_limit?: number | null;
          is_self_paced?: boolean;
          status?: string;
          start_date?: string | null;
          end_date?: string | null;
          has_end_date?: boolean | null;
          session_time?: string | null;
          selected_days?: string[] | null;
          frequency?: string | null;
          meeting_link?: string | null;
          timezone?: string | null;
          age_group?: string | null;
          display_order?: number | null;
        };
        Relationships: [
          {
            foreignKeyName: "courses_instructor_id_fkey";
            columns: ["instructor_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      enrollments: {
        Row: {
          id: string;
          student_id: string | null;
          course_id: string;
          status: string;
          enrolled_at: string;
          completed_at: string | null;
          progress: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          student_id?: string | null;
          course_id: string;
          status?: string;
          enrolled_at?: string;
          completed_at?: string | null;
          progress?: number;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          student_id?: string | null;
          course_id?: string;
          status?: string;
          enrolled_at?: string;
          completed_at?: string | null;
          progress?: number;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "enrollments_student_id_fkey";
            columns: ["student_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "enrollments_course_id_fkey";
            columns: ["course_id"];
            isOneToOne: false;
            referencedRelation: "courses";
            referencedColumns: ["id"];
          },
        ];
      };
      homework: {
        Row: {
          id: string;
          course_id: string;
          title: string;
          description: string;
          due_date: string | null;
          max_points: number;
          attachment_url: string | null;
          is_published: boolean;
          created_at: string;
          updated_at: string;
          points: number | null;
          submission_type: string;
          attachments: Json | null;
        };
        Insert: {
          id?: string;
          course_id: string;
          title: string;
          description: string;
          due_date?: string | null;
          max_points?: number;
          attachment_url?: string | null;
          is_published?: boolean;
          created_at?: string;
          updated_at?: string;
          points?: number | null;
          submission_type?: string;
          attachments?: Json | null;
        };
        Update: {
          id?: string;
          course_id?: string;
          title?: string;
          description?: string;
          due_date?: string | null;
          max_points?: number;
          attachment_url?: string | null;
          is_published?: boolean;
          created_at?: string;
          updated_at?: string;
          points?: number | null;
          submission_type?: string;
          attachments?: Json | null;
        };
        Relationships: [
          {
            foreignKeyName: "homework_course_id_fkey";
            columns: ["course_id"];
            isOneToOne: false;
            referencedRelation: "courses";
            referencedColumns: ["id"];
          },
        ];
      };
      messages: {
        Row: {
          id: string;
          course_id: string;
          sender_id: string;
          content: string;
          attachment_url: string | null;
          is_announcement: boolean;
          created_at: string;
          updated_at: string;
          recipient_id: string | null;
          attachments: Json | null;
        };
        Insert: {
          id?: string;
          course_id: string;
          sender_id: string;
          content: string;
          attachment_url?: string | null;
          is_announcement?: boolean;
          created_at?: string;
          updated_at?: string;
          recipient_id?: string | null;
          attachments?: Json | null;
        };
        Update: {
          id?: string;
          course_id?: string;
          sender_id?: string;
          content?: string;
          attachment_url?: string | null;
          is_announcement?: boolean;
          created_at?: string;
          updated_at?: string;
          recipient_id?: string | null;
          attachments?: Json | null;
        };
        Relationships: [
          {
            foreignKeyName: "messages_course_id_fkey";
            columns: ["course_id"];
            isOneToOne: false;
            referencedRelation: "courses";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "messages_sender_id_fkey";
            columns: ["sender_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "messages_recipient_id_fkey";
            columns: ["recipient_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      profiles: {
        Row: {
          id: string;
          email: string;
          first_name: string;
          last_name: string;
          role: string;
          avatar_url: string | null;
          bio: string | null;
          phone: string | null;
          date_of_birth: string | null;
          parent_id: string | null;
          created_at: string;
          updated_at: string;
          neurodiversity_profile: string[] | null;
          expertise: string[] | null;
          hourly_rate: number | null;
          years_experience: number | null;
          age: number | null;
          other_needs: string | null;
          grade_level: string | null;
          interests: string[] | null;
          full_name: string | null;
        };
        Insert: {
          id: string;
          email: string;
          first_name: string;
          last_name: string;
          role: string;
          avatar_url?: string | null;
          bio?: string | null;
          phone?: string | null;
          date_of_birth?: string | null;
          parent_id?: string | null;
          created_at?: string;
          updated_at?: string;
          neurodiversity_profile?: string[] | null;
          expertise?: string[] | null;
          hourly_rate?: number | null;
          years_experience?: number | null;
          age?: number | null;
          other_needs?: string | null;
          grade_level?: string | null;
          interests?: string[] | null;
          full_name?: never;
        };
        Update: {
          id?: string;
          email?: string;
          first_name?: string;
          last_name?: string;
          role?: string;
          avatar_url?: string | null;
          bio?: string | null;
          phone?: string | null;
          date_of_birth?: string | null;
          parent_id?: string | null;
          created_at?: string;
          updated_at?: string;
          neurodiversity_profile?: string[] | null;
          expertise?: string[] | null;
          hourly_rate?: number | null;
          years_experience?: number | null;
          age?: number | null;
          other_needs?: string | null;
          grade_level?: string | null;
          interests?: string[] | null;
          full_name?: never;
        };
        Relationships: [
          {
            foreignKeyName: "profiles_parent_id_fkey";
            columns: ["parent_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      questions: {
        Row: {
          id: string;
          topic_id: string;
          author_id: string;
          title: string;
          image_url: string | null;
          answer_count: number;
          vote_count: number;
          view_count: number;
          is_answered: boolean;
          best_answer_id: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          topic_id: string;
          author_id: string;
          title: string;
          image_url?: string | null;
          answer_count?: number;
          vote_count?: number;
          view_count?: number;
          is_answered?: boolean;
          best_answer_id?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          topic_id?: string;
          author_id?: string;
          title?: string;
          image_url?: string | null;
          answer_count?: number;
          vote_count?: number;
          view_count?: number;
          is_answered?: boolean;
          best_answer_id?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "questions_topic_id_fkey";
            columns: ["topic_id"];
            isOneToOne: false;
            referencedRelation: "topics";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "questions_author_id_fkey";
            columns: ["author_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      resources: {
        Row: {
          id: string;
          course_id: string;
          title: string;
          description: string | null;
          resource_type: string;
          file_url: string | null;
          file_size: number | null;
          is_public: boolean;
          created_at: string;
          updated_at: string;
          file_type: string | null;
          link_url: string | null;
        };
        Insert: {
          id?: string;
          course_id: string;
          title: string;
          description?: string | null;
          resource_type: string;
          file_url?: string | null;
          file_size?: number | null;
          is_public?: boolean;
          created_at?: string;
          updated_at?: string;
          file_type?: string | null;
          link_url?: string | null;
        };
        Update: {
          id?: string;
          course_id?: string;
          title?: string;
          description?: string | null;
          resource_type?: string;
          file_url?: string | null;
          file_size?: number | null;
          is_public?: boolean;
          created_at?: string;
          updated_at?: string;
          file_type?: string | null;
          link_url?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "resources_course_id_fkey";
            columns: ["course_id"];
            isOneToOne: false;
            referencedRelation: "courses";
            referencedColumns: ["id"];
          },
        ];
      };
      reviews: {
        Row: {
          id: string;
          course_id: string;
          student_id: string;
          rating: number;
          comment: string | null;
          is_published: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          course_id: string;
          student_id: string;
          rating: number;
          comment?: string | null;
          is_published?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          course_id?: string;
          student_id?: string;
          rating?: number;
          comment?: string | null;
          is_published?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "reviews_course_id_fkey";
            columns: ["course_id"];
            isOneToOne: false;
            referencedRelation: "courses";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "reviews_student_id_fkey";
            columns: ["student_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      sessions: {
        Row: {
          id: string;
          course_id: string;
          title: string;
          description: string | null;
          session_date: string;
          duration_minutes: number;
          is_recorded: boolean;
          recording_url: string | null;
          status: string;
          created_at: string;
          updated_at: string;
          meeting_id: string | null;
          duration: number | null;
          student_id: string | null;
        };
        Insert: {
          id?: string;
          course_id: string;
          title: string;
          description?: string | null;
          session_date: string;
          duration_minutes: number;
          is_recorded?: boolean;
          recording_url?: string | null;
          status?: string;
          created_at?: string;
          updated_at?: string;
          meeting_id?: string | null;
          duration?: number | null;
          student_id?: string | null;
        };
        Update: {
          id?: string;
          course_id?: string;
          title?: string;
          description?: string | null;
          session_date?: string;
          duration_minutes?: number;
          is_recorded?: boolean;
          recording_url?: string | null;
          status?: string;
          created_at?: string;
          updated_at?: string;
          meeting_id?: string | null;
          duration?: number | null;
          student_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "sessions_course_id_fkey";
            columns: ["course_id"];
            isOneToOne: false;
            referencedRelation: "courses";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "sessions_student_id_fkey";
            columns: ["student_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      submissions: {
        Row: {
          id: string;
          homework_id: string;
          student_id: string | null;
          submission_text: string | null;
          attachment_url: string | null;
          submitted_at: string;
          grade: number | null;
          feedback: string | null;
          graded_at: string | null;
          status: string;
          created_at: string;
          updated_at: string;
          content: string | null;
          file_url: string | null;
          student_profile_id: string | null;
        };
        Insert: {
          id?: string;
          homework_id: string;
          student_id?: string | null;
          submission_text?: string | null;
          attachment_url?: string | null;
          submitted_at?: string;
          grade?: number | null;
          feedback?: string | null;
          graded_at?: string | null;
          status?: string;
          created_at?: string;
          updated_at?: string;
          content?: string | null;
          file_url?: string | null;
          student_profile_id?: string | null;
        };
        Update: {
          id?: string;
          homework_id?: string;
          student_id?: string | null;
          submission_text?: string | null;
          attachment_url?: string | null;
          submitted_at?: string;
          grade?: number | null;
          feedback?: string | null;
          graded_at?: string | null;
          status?: string;
          created_at?: string;
          updated_at?: string;
          content?: string | null;
          file_url?: string | null;
          student_profile_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "submissions_homework_id_fkey";
            columns: ["homework_id"];
            isOneToOne: false;
            referencedRelation: "homework";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "submissions_student_id_fkey";
            columns: ["student_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      topics: {
        Row: {
          id: string;
          name: string;
          slug: string;
          description: string;
          cover_image_url: string | null;
          created_by: string;
          is_featured: boolean;
          question_count: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          slug: string;
          description: string;
          cover_image_url?: string | null;
          created_by: string;
          is_featured?: boolean;
          question_count?: number;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          name?: string;
          slug?: string;
          description?: string;
          cover_image_url?: string | null;
          created_by?: string;
          is_featured?: boolean;
          question_count?: number;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "topics_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      votes: {
        Row: {
          id: string;
          user_id: string;
          question_id: string | null;
          answer_id: string | null;
          vote_type: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          question_id?: string | null;
          answer_id?: string | null;
          vote_type: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          question_id?: string | null;
          answer_id?: string | null;
          vote_type?: string;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "votes_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "votes_question_id_fkey";
            columns: ["question_id"];
            isOneToOne: false;
            referencedRelation: "questions";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "votes_answer_id_fkey";
            columns: ["answer_id"];
            isOneToOne: false;
            referencedRelation: "answers";
            referencedColumns: ["id"];
          },
        ];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      increment: {
        Args: { table_name: string; row_id: string; column_name: string };
        Returns: undefined;
      };
    };
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

type PublicSchema = Database["public"];

export type Tables<T extends keyof PublicSchema["Tables"]> = PublicSchema["Tables"][T]["Row"];
export type TablesInsert<T extends keyof PublicSchema["Tables"]> =
  PublicSchema["Tables"][T]["Insert"];
export type TablesUpdate<T extends keyof PublicSchema["Tables"]> =
  PublicSchema["Tables"][T]["Update"];
