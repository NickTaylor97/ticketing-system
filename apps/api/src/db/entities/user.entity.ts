import {
  Entity,
  Column,
  Unique,
  PrimaryGeneratedColumn,
  OneToMany,
  type Relation,
} from "typeorm";
import { Reservation } from "./reservation.entity";

@Entity("users")
@Unique("users_email_unique", ["email"])
export class User {
  @PrimaryGeneratedColumn("uuid", { primaryKeyConstraintName: "users_pkey" })
  id!: string;

  @Column({ name: "email", type: "text" })
  email!: string;

  @Column({ name: "first_name", type: "text" })
  firstName!: string;

  @Column({ name: "last_name", type: "text" })
  lastName!: string;

  @Column({ name: "hashed_password", type: "text" })
  hashedPassword!: string;

  @Column({ name: "created_at", type: "timestamptz", default: () => "now()" })
  createdAt!: Date;

  @Column({ name: "updated_at", type: "timestamptz", default: () => "now()" })
  updatedAt!: Date;

  @OneToMany(() => Reservation, (related) => related.user)
  reservations!: Relation<Reservation[]>;
}
