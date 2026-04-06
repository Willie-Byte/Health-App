from app.db.session import SessionLocal
from app.models.user import User

db = SessionLocal()

email = "galdamezwilson@gmail.com"

users = db.query(User).all()

if not users:
    print("No users found in the database.")
else:
    print("Users in database:")
    for user in users:
        print(f"id={user.id}, email={user.email}, role={user.role}")

    existing_user = db.query(User).filter(User.email == email).first()

    if existing_user:
        existing_user.role = "admin"
        db.commit()
        print(f"Updated existing user {email} to admin.")
    else:
        print(f"No user found with email: {email}")

db.close()