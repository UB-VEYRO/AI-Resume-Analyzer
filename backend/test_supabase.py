
from app.services.supabase_client import get_supabase

try:
    client = get_supabase()

    response = (
        client.table("skills")
        .select("id")
        .limit(1)
        .execute()
    )

    print("Supabase connection successful!")
    print("Database query executed successfully.")

except Exception as error:
    print("Supabase connection failed:")
    print(type(error).__name__, str(error))
