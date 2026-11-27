
from app.services.supabase_client import get_supabase

client = get_supabase()

email = input("Enter your Supabase email: ")
password = input("Enter your Supabase password: ")

response = client.auth.sign_in_with_password({
    "email": email,
    "password": password
})

print("\nLogin successful!")
print("Access token:")
print(response.session.access_token)
