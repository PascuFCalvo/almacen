-- Agregar columna email a profiles
ALTER TABLE profiles ADD COLUMN email VARCHAR(255);

-- Poblar emails desde auth.users
UPDATE profiles
SET email = u.email
FROM auth.users u
WHERE profiles.id = u.id;

-- Hacer email NOT NULL despues de poblar
ALTER TABLE profiles ALTER COLUMN email SET NOT NULL;

-- Indice unico para email
CREATE UNIQUE INDEX idx_profiles_email ON profiles(email);

-- Actualizar el trigger para incluir email al crear usuario
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name, email)
  VALUES (NEW.id, COALESCE(NEW.raw_user_meta_data->>'full_name', ''), NEW.email);
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
