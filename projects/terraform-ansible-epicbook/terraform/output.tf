
output "instance_public_ip" {
  description = "The public IP of the instance"
  value       = module.compute.instance_public_ip
}


output "db_instance_endpoint" {
  description = "The endpoint of the database"
  value       = module.database.db_instance_endpoint

}

output "db_address" {
  description = "The address of the database or hostname"
  value       = module.database.db_address
}

output "db_port" {
  description = "The port of the database"
  value       = module.database.db_port
}

output "db_name" {
  description = "The name of the database"
  value       = module.database.db_name
}