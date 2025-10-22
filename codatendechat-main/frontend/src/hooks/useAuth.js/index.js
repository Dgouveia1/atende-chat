import { useState, useEffect } from "react";
import { useHistory } from "react-router-dom";
import { toast } from "react-toastify";
import { i18n } from "../../translate/i18n";
import toastError from "../../errors/toastError";
import { supabase } from "../../services/supabaseClient";
import moment from "moment";

const useAuth = () => {
  const history = useHistory();
  const [isAuth, setIsAuth] = useState(false);
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState(null);

  useEffect(() => {
    setLoading(true);
    const { data: { session } } = supabase.auth.getSession();

    if (session) {
      setUser(session.user);
      setIsAuth(true);
    }
    setLoading(false);


    const { data: authListener } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        setLoading(true);
        const currentUser = session?.user;
        setUser(currentUser ?? null);
        setIsAuth(!!currentUser);
        setLoading(false);
        if (event === 'SIGNED_OUT') {
            history.push('/login');
        }
      }
    );

    return () => {
      authListener.subscription.unsubscribe();
    };
  }, [history]);

  const handleLogin = async (userData) => {
    setLoading(true);
    try {
      const { data: { user }, error } = await supabase.auth.signInWithPassword({
        email: userData.email,
        password: userData.password,
      });

      if (error) {
        toastError(error.message);
      } else {
        const { data: company, error: companyError } = await supabase
          .from("companies")
          .select("dueDate")
          .eq("owner_id", user.id)
          .single();

        if (companyError) {
          toastError(companyError.message);
        } else {
          const dueDate = company.dueDate;
          const before = moment(moment().format()).isBefore(dueDate);

          if (before) {
            toast.success(i18n.t("auth.toasts.success"));
            history.push("/tickets");
          } else {
            toastError(`Opss! Sua assinatura venceu ${moment(dueDate).format("DD/MM/yyyy")}.
Entre em contato com o Suporte para mais informações! `);
          }
        }
      }
    } catch (err) {
      toastError(err);
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    setLoading(true);
    try {
      const { error } = await supabase.auth.signOut();
      if (error) {
        toastError(error.message);
      } else {
          history.push("/login");
      }
    } catch (err) {
      toastError(err);
    } finally {
      setLoading(false);
    }
  };

  const handleSignUp = async (userData) => {
    setLoading(true);
    try {
        const { data: { user }, error } = await supabase.auth.signUp({
            email: userData.email,
            password: userData.password,
            options: {
                data: {
                    name: userData.name,
                    planId: userData.planId,
                    phone: userData.phone
                }
            }
        });
        if (error) {
            toastError(error.message);
        } else {
            toast.success("User created! Check your email for verification.");
            history.push("/login");
        }
    } catch (err) {
        toastError(err);
    } finally {
        setLoading(false);
    }
  }

  const getCurrentUserInfo = async () => {
    const { data: { user } } = await supabase.auth.getUser()
    return user;
  };

  return {
    isAuth,
    user,
    loading,
    handleLogin,
    handleLogout,
    handleSignUp,
    getCurrentUserInfo,
  };
};

export default useAuth;
