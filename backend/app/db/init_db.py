from sqlalchemy import inspect, text

from .database import engine
from ..models.database import Base


def _sync_missing_columns() -> None:
    inspector = inspect(engine)

    for table_name, table in Base.metadata.tables.items():
        if not inspector.has_table(table_name):
            continue

        existing_columns = {column["name"] for column in inspector.get_columns(table_name)}
        for column in table.columns:
            if column.name in existing_columns:
                continue

            column_type = str(column.type.compile(engine.dialect))
            alter_sql = f"ALTER TABLE {table_name} ADD COLUMN {column.name} {column_type}"
            with engine.begin() as connection:
                connection.execute(text(alter_sql))


def init_db():
    Base.metadata.create_all(bind=engine)
    _sync_missing_columns()
    print("Database initialized")

if __name__ == "__main__":
    init_db()
